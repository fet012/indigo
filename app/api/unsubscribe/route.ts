// app/api/unsubscribe/route.ts
// POST /api/unsubscribe?t=<token>
//  - One-click unsubscribe from mail apps (RFC 8058): form body "List-Unsubscribe=One-Click".
//  - The /unsubscribe page: JSON body { action: "unsubscribe" | "resubscribe" }.
// No GET handler on purpose: link scanners open URLs in emails and must not unsubscribe anyone.
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Guest from "@/models/Guest";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";

export async function POST(req: Request) {
  const email = verifyUnsubscribeToken(new URL(req.url).searchParams.get("t"));
  if (!email) {
    return NextResponse.json({ code: "INVALID_LINK", message: "This unsubscribe link is invalid." }, { status: 400 });
  }

  let action: "unsubscribe" | "resubscribe" = "unsubscribe";
  if (req.headers.get("content-type")?.includes("application/json")) {
    const body = await req.json().catch(() => ({}));
    if (body?.action === "resubscribe") action = "resubscribe";
  }

  try {
    await dbConnect();
    await Guest.updateOne(
      { email },
      action === "unsubscribe"
        ? { $set: { emailOptOut: true, unsubscribedAt: new Date() } }
        : { $set: { emailOptOut: false }, $unset: { unsubscribedAt: 1 } }
    );
    return NextResponse.json({ success: true, action });
  } catch (err) {
    console.error("Unsubscribe failed:", err);
    return NextResponse.json({ code: "SERVER_ERROR", message: "Something went wrong. Please try again." }, { status: 500 });
  }
}
