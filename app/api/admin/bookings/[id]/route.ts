import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import { getSession } from "@/lib/auth";
import Guest from "@/models/Guest";
import { sendThankYouEmail } from "@/lib/email";

const patchSchema = z.object({
  status: z.enum(["confirmed", "seated", "completed", "cancelled", "no_show"]),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!isValidObjectId(params.id)) return NextResponse.json({ message: "Not found" }, { status: 404 });

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Invalid status" }, { status: 400 });
  const { status } = parsed.data;

  try {
    await dbConnect();
    const booking = await Booking.findByIdAndUpdate(
      params.id,
      {
        $set: { status },
        $push: { events: { at: new Date(), by: session.email, action: `status → ${status}` } },
      },
      { new: false } // the previous version, to tell whether this request changed the status
    );
    if (!booking) return NextResponse.json({ message: "Not found" }, { status: 404 });

    // Thank-you email, only when the booking has just become "completed". Fire-and-forget:
    // the response doesn't wait, and sendEmail() never throws.
    if (status === "completed" && booking.status !== "completed") {
      Guest.findById(booking.guestId, "firstName email")
        .lean()
        .then((guest: any) => (guest?.email ? sendThankYouEmail(booking, guest) : undefined))
        .catch((err) => console.error(`[admin] thank-you email for ${booking.reference} failed:`, err));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[admin] booking status update failed:", err);
    return NextResponse.json({ message: "Couldn't update the booking. Please try again." }, { status: 500 });
  }
}
