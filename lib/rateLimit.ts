// lib/rateLimit.ts
import crypto from "crypto";
import RateLimit from "@/models/RateLimit";

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

/**
 * Returns true if `key` has exceeded `limit` hits in the current window.
 * The key is hashed so raw IP addresses are never stored.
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
