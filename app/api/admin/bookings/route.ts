// app/api/admin/bookings/route.ts
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getBookingsForDate, lagosToday } from "@/lib/adminBookings";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const param = new URL(req.url).searchParams.get("date");
  const date = param && /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : lagosToday();

  return NextResponse.json({ date, bookings: await getBookingsForDate(date) });
}
