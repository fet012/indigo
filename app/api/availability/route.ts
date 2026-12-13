// app/api/availability/route.ts
// GET /api/availability?date=YYYY-MM-DD&party=N
// Daily capacity: one headcount query per request. Every opening-hours time is returned;
// they're all available or all unavailable, depending on whether the party fits that day.
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { getDayCapacity } from "@/lib/availability";
import { slotTimesFor } from "@/lib/hours";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const partySize = parseInt(searchParams.get("party") || "", 10);

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !(partySize >= 1)) {
    return NextResponse.json({ code: "BAD_REQUEST", message: "Missing or invalid date or party size" }, { status: 400 });
  }

  try {
    await dbConnect();
    // A day staff have stopped is reported as fully booked (isFullyBooked), so the booking page
    // shows its usual message. `remaining` stays the real seat count for the staff dialog.
    const { remaining, isFullyBooked } = await getDayCapacity(date);
    const fitsParty = !isFullyBooked && remaining >= partySize;
    const slots = slotTimesFor(date).map((time) => ({ time, available: fitsParty }));
    return NextResponse.json({ date, partySize, isFullyBooked, fitsParty, remaining, slots });
  } catch (error) {
    console.error("Availability error:", error);
    return NextResponse.json({ code: "SERVER_ERROR", message: "Failed to fetch availability" }, { status: 500 });
  }
}
