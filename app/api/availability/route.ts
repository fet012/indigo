import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { checkAvailability } from "@/lib/availability";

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
    
    // Generate all possible time slots for this day (9:00 AM to 7:00 PM)
    const slots = [];
    let currentHour = 9; // 9:00 AM
    let currentMin = 0;
    
    // Last seating is 7:00 PM (19:00) because the duration is 2 hours and closing is 9:00 PM
    while (currentHour < 19 || (currentHour === 19 && currentMin === 0)) {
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