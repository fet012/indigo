import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/db";
import StaffUser from "@/models/StaffUser";
import { createSession } from "@/lib/auth";

export async function POST(req: Request) {
  await dbConnect();
  const { email, password } = await req.json();
  if (!email || !password) return NextResponse.json({ message: "Missing credentials" }, { status: 400 });

  const user = await StaffUser.findOne({ email: email.toLowerCase() });
  if (!user) return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });

  await createSession({ userId: user._id.toString(), email: user.email, role: user.role });
  user.lastLoginAt = new Date();
  await user.save();

  return NextResponse.json({ success: true });
}