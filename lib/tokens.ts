// lib/tokens.ts
import crypto from "crypto";

export function generateManageToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
/** 32-character random token saved in the guest's browser by /welcome (store only its hash). */
export function generateDeviceToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export const DEVICE_TOKEN_RE = /^[A-Za-z0-9_-]{32}$/;
