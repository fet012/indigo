// app/api/admin/bookings/route.ts
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import { isValidObjectId } from "mongoose";
import { bookingsForGuest, getBookingsForDate, lagosToday, searchBookings } from "@/lib/adminBookings";
import { createBooking } from "@/lib/availability";
import { staffBookingSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/phone";
import { sendConfirmationEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const guest = searchParams.get("guest");
  if (guest) return NextResponse.json({ bookings: isValidObjectId(guest) ? await bookingsForGuest(guest) : [] });
  const q = searchParams.get("q");
  if (q) return NextResponse.json({ q, bookings: await searchBookings(q) });

  const param = searchParams.get("date");
  const date = param && /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : lagosToday();

  return NextResponse.json({ date, bookings: await getBookingsForDate(date) });
}

/** Staff "New reservation": bypasses the daily guest limit and online booking rules. */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const parsed = staffBookingSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: parsed.error.issues[0].message }, { status: 400 });
  }
  const { sendConfirmation, ...data } = parsed.data;

  const phone = normalizePhone("NG", data.guest.phone);
  if (!phone) {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: "Enter a valid phone number." }, { status: 400 });
  }

  try {
    await dbConnect();
    const result = await createBooking(
      {
        ...data,
        guest: {
          ...data.guest,
          phone,
          occasion: data.guest.occasion || undefined,
          specialRequests: data.guest.specialRequests || undefined,
        },
      },
      { source: "staff", enforceCapacity: false, createdBy: session.email }
    );
    if (!result.success) throw new Error(result.error); // not reachable without enforceCapacity

    if (sendConfirmation) {
      const populated = await result.booking.populate("guestId");
      const sent = await sendConfirmationEmail(result.booking, populated.guestId, result.manageToken);
      await Booking.updateOne({ _id: result.booking._id }, { emailStatus: sent ? "sent" : "failed" });
    }

    return NextResponse.json({ success: true, reference: result.booking.reference, date: data.date }, { status: 201 });
  } catch (err) {
    console.error("Staff booking failed:", err);
    return NextResponse.json({ code: "SERVER_ERROR", message: "Couldn't save the reservation. Please try again." }, { status: 500 });
  }
}
