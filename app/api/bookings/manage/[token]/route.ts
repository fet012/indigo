// app/api/bookings/manage/[token]/route.ts
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import SlotUsage from "@/models/SlotUsage";
import { hashToken } from "@/lib/tokens";
import { venueConfig } from "@/lib/venue.config";

export async function DELETE(req: Request, { params }: { params: { token: string } }) {
  await dbConnect();
  const booking = await Booking.findOne({ manageTokenHash: hashToken(params.token) });

  if (!booking) return NextResponse.json({ message: "Not found" }, { status: 404 });
  if (booking.status === "cancelled") return NextResponse.json({ success: true });

  // Free up the slots
  const blocks = [];
  let [hour, min] = booking.time.split(":").map(Number);
  let current = hour * 60 + min;
  for (let i = 0; i < venueConfig.booking.durationMinutes; i += 30) {
    const h = Math.floor(current / 60).toString().padStart(2, "0");
    const m = (current % 60).toString().padStart(2, "0");
    blocks.push(`${h}:${m}`);
    current += 30;
  }

  for (const block of blocks) {
    await SlotUsage.updateOne(
      { date: booking.date, poolSize: booking.poolSize, block, count: { $gt: 0 } },
      { $inc: { count: -1 } }
    );
  }

  booking.status = "cancelled";
  booking.events.push({ at: new Date(), by: "guest", action: "cancelled booking" });
  await booking.save();

  return NextResponse.json({ success: true });
}