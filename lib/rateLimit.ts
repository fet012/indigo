// lib/rateLimit.ts
// Fixed-window rate limiter stored in MongoDB (models/RateLimit.ts, TTL-indexed), so it works
// across processes and restarts without Redis. Used by the public POST routes and staff login.
import crypto from "crypto";
import { NextResponse } from "next/server";
import RateLimit from "@/models/RateLimit";

/**
 * Best-effort client IP. The rightmost X-Forwarded-For entry is the one added by our own proxy
 * (Vercel / Apache / Passenger); the leftmost is whatever the client chose to send, so a bot
 * could rotate it to dodge limits. Returns null if no IP is available.
 */
export function getClientIp(req: Request): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return req.headers.get("x-real-ip")?.trim() || null;
}

/**
 * Returns true if `key` has exceeded `limit` hits in the current window.
 * The key is hashed so raw IP addresses and emails are never stored.
 * Assumes dbConnect() has already been called.
 */
export async function isRateLimited(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const windowMs = windowSeconds * 1000;
  const windowIndex = Math.floor(Date.now() / windowMs);
  const hashed = crypto.createHash("sha256").update(key).digest("hex").slice(0, 32);
  const bucketKey = `${hashed}:${windowIndex}`;
  const expiresAt = new Date((windowIndex + 1) * windowMs + 60_000);

  const hit = () =>
    RateLimit.findOneAndUpdate(
      { key: bucketKey },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, new: true }
    );

  let doc;
  try {
    doc = await hit();
  } catch (err: any) {
    // Two concurrent upserts can race on the unique key; the retry will find the doc.
    if (err?.code !== 11000) throw err;
    doc = await hit();
  }
  return (doc?.count ?? 0) > limit;
}

/**
 * Per-IP limit for a public route. If the IP can't be determined, it is not limited:
 * lumping every unknown visitor into one bucket would block real guests.
 */
export async function isIpRateLimited(req: Request, scope: string, limit: number, windowSeconds: number) {
  const ip = getClientIp(req);
  if (!ip) return false;
  return isRateLimited(`${scope}:ip:${ip}`, limit, windowSeconds);
}

export const tooManyRequests = (message: string, retryAfterSeconds: number) =>
  NextResponse.json(
    { code: "RATE_LIMITED", message },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } }
  );
