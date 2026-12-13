// app/api/bookings/[token]/ics/route.ts
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import { hashToken } from "@/lib/tokens";
import { venueConfig } from "@/lib/venue.config";
import { createEvent, type DateArray } from "ics";

const LAGOS_OFFSET_MS = 60 * 60 * 1000; // WAT = UTC+1, no DST

export async function GET(req: Request, { params }: { params: { token: string } }) {
  await dbConnect();
  const b: any = await Booking.findOne({ manageTokenHash: hashToken(params.token) });

  if (!b) return NextResponse.json({ message: "Not found" }, { status: 404 });

  const [year, month, day] = b.date.split("-").map(Number);
  const [hour, min] = b.time.split(":").map(Number);

  // Booking times are Lagos local time; convert to UTC explicitly so the event lands at
  // the right time regardless of the server's timezone (Vercel runs in UTC).
  const startUtc = new Date(Date.UTC(year, month - 1, day, hour, min) - LAGOS_OFFSET_MS);
  const start: DateArray = [
    startUtc.getUTCFullYear(), startUtc.getUTCMonth() + 1, startUtc.getUTCDate(),
    startUtc.getUTCHours(), startUtc.getUTCMinutes(),
  ];

  const event = {
    start,
    startInputType: "utc" as const,
    startOutputType: "utc" as const,
    duration: { minutes: venueConfig.booking.durationMinutes },
    title: `Dinner at Indigo by Fortys`,
    description: `Booking ${b.reference} · ${b.partySize} guests`,
    location: "33 Akerele Rd, Surulere, Lagos (Rooftop)",
    status: "CONFIRMED" as const,
    busyStatus: "BUSY" as const,
  };

  const { error, value } = createEvent(event);
  if (error || !value) return NextResponse.json({ message: "ICS error" }, { status: 500 });

  return new NextResponse(value, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="indigo-${b.reference}.ics"`,
    },
  });
}