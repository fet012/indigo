// app/api/bookings/[token]/ics/route.ts
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import { hashToken } from "@/lib/tokens";
import ics from "ics";

export async function GET(req: Request, { params }: { params: { token: string } }) {
  await dbConnect();
  const b: any = await Booking.findOne({ manageTokenHash: hashToken(params.token) });

  if (!b) return NextResponse.json({ message: "Not found" }, { status: 404 });

  const [year, month, day] = b.date.split("-").map(Number);
  const [hour, min] = b.time.split(":").map(Number);

  const event = {
    start: [year, month, day, hour, min] as [number, number, number, number, number],
    duration: { minutes: 120 },
    title: `Dinner at Indigo by Fortys`,
    description: `Booking ${b.reference} · ${b.partySize} guests`,
    location: "33 Akerele Rd, Surulere, Lagos (Rooftop)",
    status: "CONFIRMED" as const,
    busyStatus: "BUSY" as const,
  };

  const { error, value } = ics.createEvent(event);
  if (error || !value) return NextResponse.json({ message: "ICS error" }, { status: 500 });

  return new NextResponse(value, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="indigo-${b.reference}.ics"`,
    },
  });
}