// app/api/bookings/route.ts
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { createBookingSafe } from "@/lib/availability";
import { createBookingSchema } from "@/lib/validators";
import Booking from "@/models/Booking";
import { sendConfirmationEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();

    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", message: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const result = await createBookingSafe(parsed.data);

    if (!result.success) {
      return NextResponse.json(
        { code: "SLOT_TAKEN", message: result.error },
        { status: 409 }
      );
    }

    // Send email (non-blocking — booking still succeeds if this fails)
    try {
      const populated = await result.booking.populate("guestId");
      const emailSent = await sendConfirmationEmail(result.booking, populated.guestId);
      await Booking.findByIdAndUpdate(result.booking._id, {
        emailStatus: emailSent ? "sent" : "failed",
      });
    } catch (emailErr) {
      console.error("Email dispatch failed:", emailErr);
      await Booking.findByIdAndUpdate(result.booking._id, { emailStatus: "failed" });
    }

    return NextResponse.json(
      {
        success: true,
        reference: result.booking.reference,
        manageToken: result.manageToken,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Booking error:", error);
    return NextResponse.json(
      { code: "SERVER_ERROR", message: "Failed to create booking" },
      { status: 500 }
    );
  }
}