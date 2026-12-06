import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import { getSession } from "@/lib/auth";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const { status } = await req.json();

  const booking = await Booking.findByIdAndUpdate(
    params.id,
    {
      status,
      $push: { events: { at: new Date(), by: session.email, action: `status → ${status}` } },
    },
    { new: true }
  );

  if (!booking) return NextResponse.json({ message: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
