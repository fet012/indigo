// app/api/admin/bookings/route.ts
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  await dbConnect();
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") || new Date().toISOString().split("T")[0];

  const bookings = await Booking.find({ date }).populate("guestId").lean();

  const flat = bookings.map((b: any) => ({
    _id: b._id.toString(),
    reference: b.reference,
    partySize: b.partySize,
    time: b.time,
    status: b.status,
    specialRequests: b.specialRequests,
    guest: {
      firstName: b.guestId?.firstName || "—",
      lastName: b.guestId?.lastName || "",
      phone: b.guestId?.phone || "",
      email: b.guestId?.email || "",
    },
  }));

  return NextResponse.json({ bookings: flat });
}