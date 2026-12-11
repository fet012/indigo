import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { checkAvailability } from "@/lib/availability";
import { slotTimesFor } from "@/lib/hours";

export async function GET(req: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    const partyStr = searchParams.get("party");

    if (!date || !partyStr) {
      return NextResponse.json({ code: "BAD_REQUEST", message: "Missing date or party size" }, { status: 400 });
    }

    const partySize = parseInt(partyStr);

    // Start times come from venueConfig.hours (empty on closed days).
    const slots = [];
    for (const time of slotTimesFor(date)) {
      const result = await checkAvailability(date, time, partySize);
      slots.push({ time, available: result.available });
    }

    return NextResponse.json({ date, partySize, slots });
  } catch (error) {
    return NextResponse.json({ code: "SERVER_ERROR", message: "Failed to fetch availability" }, { status: 500 });
  }
}