import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const DEV_SECRET = "dev-secret-change-me-in-production";

/**
 * The JWT signing key. In production a missing SESSION_SECRET is a hard error: falling back to
 * a public default would let anyone forge a staff session. Read lazily so `next build` works.
 */
function secretKey() {
  const s = process.env.SESSION_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is not set");
    return new TextEncoder().encode(DEV_SECRET);
  }
  return new TextEncoder().encode(s);
}

export type Session = { userId: string; email: string; role: "admin" | "host" };

export async function createSession(payload: Session) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());
  cookies().set("session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
}

/** The signed-in staff member, or null if the cookie is missing, expired, tampered with or malformed. */
export async function getSession(): Promise<Session | null> {
  const token = cookies().get("session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.userId !== "string" || typeof payload.email !== "string") return null;
    if (payload.role !== "admin" && payload.role !== "host") return null;
    return { userId: payload.userId, email: payload.email, role: payload.role };
  } catch (err) {
    if (err instanceof Error && err.message === "SESSION_SECRET is not set") console.error("[auth]", err.message);
    return null;
  }
}

export async function destroySession() {
  cookies().delete("session");
}
