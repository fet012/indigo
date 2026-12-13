import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/db";
import StaffUser from "@/models/StaffUser";
import { createSession } from "@/lib/auth";
import { isIpRateLimited, isRateLimited, tooManyRequests } from "@/lib/rateLimit";

const LOGIN_LIMIT = { perIp: 20, perEmail: 10, windowSeconds: 15 * 60 };

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  // Trim: mobile keyboards and autofill often add a trailing space to the email.
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) return NextResponse.json({ message: "Missing credentials" }, { status: 400 });
  if (email.length > 254 || password.length > 200) {
    return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });
  }

  try {
    await dbConnect();

    // Brute-force guard: every attempt counts, per network and per account.
    if (
      (await isIpRateLimited(req, "login", LOGIN_LIMIT.perIp, LOGIN_LIMIT.windowSeconds)) ||
      (await isRateLimited(`login:email:${email}`, LOGIN_LIMIT.perEmail, LOGIN_LIMIT.windowSeconds))
    ) {
      console.warn(`[login] rate limited for ${email}`);
      return tooManyRequests("Too many sign-in attempts. Please wait 15 minutes and try again.", LOGIN_LIMIT.windowSeconds);
    }

    const user = await StaffUser.findOne({ email });
    // Same message to the browser either way; the server log says which (check your hosting logs).
    if (!user) {
      console.warn(`[login] no staff account for ${email} in database "${StaffUser.db.name}"`);
      return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      console.warn(`[login] wrong password for ${email}`);
      return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });
    }

    await createSession({ userId: user._id.toString(), email: user.email, role: user.role });
    user.lastLoginAt = new Date();
    await user.save();

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[login] failed:", err);
    return NextResponse.json({ message: "Sign-in is unavailable right now. Please try again." }, { status: 500 });
  }
}
