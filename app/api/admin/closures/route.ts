// app/api/admin/closures/route.ts
// Staff-only "Stop online bookings" switch, per date.
//   GET ?date=YYYY-MM-DD           → { date, closed, closedBy?, closedAt? }
//   PUT { date, closed: boolean }  → same shape, after the change
// Stopping only affects the public booking page / API. Staff "New reservation" still works.
import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getDayClosure, setDayClosed } from "@/lib/availability";

export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const putSchema = z.object({ date: z.string().regex(DATE_RE), closed: z.boolean() });

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const date = new URL(req.url).searchParams.get("date") || "";
  if (!DATE_RE.test(date)) return NextResponse.json({ message: "Invalid date" }, { status: 400 });

  try {
    await dbConnect();
    return NextResponse.json({ date, ...(await getDayClosure(date)) });
  } catch (err) {
    console.error("[admin] closure lookup failed:", err);
    return NextResponse.json({ message: "Couldn't load the booking status." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const parsed = putSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Invalid request" }, { status: 400 });
  const { date, closed } = parsed.data;

  try {
    await dbConnect();
    const result = await setDayClosed(date, closed, session.email);
    console.info(`[admin] online bookings ${closed ? "stopped" : "reopened"} for ${date} by ${session.email}`);
    return NextResponse.json({ date, ...result });
  } catch (err) {
    console.error("[admin] closure update failed:", err);
    return NextResponse.json({ message: "Couldn't update online bookings. Please try again." }, { status: 500 });
  }
}
