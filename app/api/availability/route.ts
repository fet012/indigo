import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { checkAvailability } from "@/lib/availability";
import { venueConfig } from "@/lib/venue.config";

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
    
    // Generate all possible time slots for this day (e.g., 16:00 to 21:30)
    const slots = [];
    let currentHour = 16; // 4:00 PM
    let currentMin = 0;
    
    while (currentHour < 21 || (currentHour === 21 && currentMin <= 30)) {
      const timeStr = `${currentHour.toString().padStart(2, "0")}:${currentMin.toString().padStart(2, "0")}`;
      
      // Check if this specific slot is available
      const result = await checkAvailability(date, timeStr, partySize);
      
      slots.push({
        time: timeStr,
        available: result.available,
      });

      currentMin += 30;
      if (currentMin === 60) { currentMin = 0; currentHour++; }
    }

    return NextResponse.json({ date, partySize, slots });
  } catch (error) {
    return NextResponse.json({ code: "SERVER_ERROR", message: "Failed to fetch availability" }, { status: 500 });
  }
}