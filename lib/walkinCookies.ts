// lib/walkinCookies.ts (server only) — the cookies that remember a guest's phone. See lib/walkinDevice.ts.
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { WALKIN_COOKIE, WALKIN_KNOWN_COOKIE } from "@/lib/walkinDevice";
import { DEVICE_TOKEN_RE } from "@/lib/tokens";

const MAX_AGE = 400 * 24 * 60 * 60; // the longest browsers allow
const base = () => ({ path: "/", sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" });

export function rememberDevice<T extends NextResponse>(res: T, token: string): T {
  res.cookies.set(WALKIN_COOKIE, token, { ...base(), httpOnly: true, maxAge: MAX_AGE });
  res.cookies.set(WALKIN_KNOWN_COOKIE, "1", { ...base(), maxAge: MAX_AGE });
  return res;
}

export function forgetDeviceCookies<T extends NextResponse>(res: T): T {
  res.cookies.set(WALKIN_COOKIE, "", { ...base(), httpOnly: true, maxAge: 0 });
  res.cookies.set(WALKIN_KNOWN_COOKIE, "", { ...base(), maxAge: 0 });
  return res;
}

/** The check-in token from the request's cookie, or null. */
export function deviceTokenFromCookie(): string | null {
  const token = cookies().get(WALKIN_COOKIE)?.value;
  return token && DEVICE_TOKEN_RE.test(token) ? token : null;
}
