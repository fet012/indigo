// app/api/bookings/route.ts
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { createBooking } from "@/lib/availability";
import { createBookingSchema } from "@/lib/validators";
import Booking from "@/models/Booking";
import { sendConfirmationEmail } from "@/lib/email";
import { isBookableTime, isWithinBookingWindow } from "@/lib/hours";
import { isIpRateLimited, isRateLimited, tooManyRequests } from "@/lib/rateLimit";

// A real guest makes one booking, maybe a couple. Venue Wi-Fi / mobile carrier NAT can put
// many guests behind one IP, so the IP limit is looser than the per-email one.
const IP_LIMIT = { max: 15, windowSeconds: 10 * 60 };
const EMAIL_LIMIT = { max: 5, windowSeconds: 60 * 60 };

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "BAD_REQUEST", message: "Invalid request." }, { status: 400 });
  }

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: parsed.error.issues[0].message },
      { status: 400 }
    );
  }

  // The form only offers valid times, but the API is public: enforce opening hours here too.
  if (!isBookableTime(parsed.data.date, parsed.data.time) || !isWithinBookingWindow(parsed.data.date, parsed.data.time)) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "We're not taking reservations at that time. Please choose another." },
      { status: 400 }
    );
  }

  let result;
  try {
    await dbConnect();

    if (await isIpRateLimited(req, "booking", IP_LIMIT.max, IP_LIMIT.windowSeconds)) {
      return tooManyRequests("Too many booking attempts from this network. Please try again in a few minutes.", IP_LIMIT.windowSeconds);
    }
    if (await isRateLimited(`booking:email:${parsed.data.guest.email}`, EMAIL_LIMIT.max, EMAIL_LIMIT.windowSeconds)) {
      return tooManyRequests("You've made several bookings in the last hour. Please call us to make another.", EMAIL_LIMIT.windowSeconds);
    }

    result = await createBooking(parsed.data, { source: "web", enforceCapacity: true });
  } catch (error) {
    console.error("[bookings] create failed:", error);
    return NextResponse.json(
      { code: "SERVER_ERROR", message: "We couldn't confirm your booking. Please try again." },
      { status: 500 }
    );
  }

  if (!result.success) {
    return NextResponse.json({ code: "FULLY_BOOKED", message: result.error }, { status: 409 });
  }

  // The booking is committed. Nothing below may turn this into an error for the guest:
  // sendEmail() never throws and times out after a few seconds; the status update is best effort.
  try {
    const populated = await result.booking.populate("guestId");
    const emailSent = await sendConfirmationEmail(result.booking, populated.guestId, result.manageToken);
    await Booking.updateOne({ _id: result.booking._id }, { emailStatus: emailSent ? "sent" : "failed" });
  } catch (emailErr) {
    console.error(`[bookings] confirmation email step failed for ${result.booking.reference}:`, emailErr);
    await Booking.updateOne({ _id: result.booking._id }, { emailStatus: "failed" }).catch(() => {});
  }

  return NextResponse.json(
    { success: true, reference: result.booking.reference, manageToken: result.manageToken },
    { status: 201 }
  );
}
