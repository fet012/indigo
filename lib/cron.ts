// lib/cron.ts — auth for the cron endpoints (/api/cron/*), hit by cPanel cron jobs.
// The secret goes in "Authorization: Bearer <CRON_SECRET>" or, if the cron can't send headers, ?key=.
import { NextResponse } from "next/server";
import crypto from "crypto";

/** null when the request may run; otherwise the error response to return. */
export function cronAuthError(req: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ message: "CRON_SECRET is not configured." }, { status: 503 });
  const given =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? new URL(req.url).searchParams.get("key") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  return ok ? null : NextResponse.json({ message: "Unauthorized" }, { status: 401 });
}
