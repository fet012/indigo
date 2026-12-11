// app/api/bookings/manage/[token]/route.ts
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import { hashToken } from "@/lib/tokens";

export async function DELETE(req: Request, { params }: { params: { token: string } }) {
  await dbConnect();
  const booking = await Booking.findOne({ manageTokenHash: hashToken(params.token) });

  if (!booking) return NextResponse.json({ message: "Not found" }, { status: 404 });
  if (booking.status === "cancelled") return NextResponse.json({ success: true });

  // Seats are freed automatically: capacity only counts "confirmed" and "seated" bookings.
  booking.status = "cancelled";
  booking.events.push({ at: new Date(), by: "guest", action: "cancelled booking" });
  await booking.save();

  return NextResponse.json({ success: true });
}