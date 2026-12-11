// lib/unsubscribe.ts (server only)
// Signed, non-expiring unsubscribe links: token = base64url(email) + "." + HMAC(email).
// The signature stops anyone unsubscribing someone else by editing the link.
import crypto from "crypto";

function secret() {
  const s = process.env.UNSUBSCRIBE_SECRET || process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is not set");
  return s || "dev-secret-change-me-in-production";
}

const sign = (email: string) =>
  crypto.createHmac("sha256", secret()).update(`unsubscribe:${email}`).digest("base64url").slice(0, 32);

export function createUnsubscribeToken(email: string): string {
  const e = email.trim().toLowerCase();
  return `${Buffer.from(e).toString("base64url")}.${sign(e)}`;
}

/** Returns the email the token was issued for, or null if it's invalid. */
export function verifyUnsubscribeToken(token: string | null | undefined): string | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const email = Buffer.from(payload, "base64url").toString("utf8");
  const expected = Buffer.from(sign(email));
  const given = Buffer.from(sig);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected) ? email : null;
}

/** Public site URL for links in emails. Set APP_URL in each environment. */
export const appUrl = () => (process.env.APP_URL || "https://indigobyfortys.com").replace(/\/+$/, "");

/** Page the guest lands on when they click "Unsubscribe" in an email. */
export const unsubscribePageUrl = (email: string) =>
  `${appUrl()}/unsubscribe?t=${encodeURIComponent(createUnsubscribeToken(email))}`;

/** One-click endpoint for the List-Unsubscribe header (Gmail / Apple Mail "Unsubscribe" button). */
export const unsubscribeOneClickUrl = (email: string) =>
  `${appUrl()}/api/unsubscribe?t=${encodeURIComponent(createUnsubscribeToken(email))}`;
