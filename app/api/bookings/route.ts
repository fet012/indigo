import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { createBookingSafe } from "@/lib/availability";
import { createBookingSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();
    
    // Validate with Zod
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ code: "VALIDATION_ERROR", message: parsed.error.errors[0].message }, { status: 400 });
    }

    // Create booking (Transaction)
    const result = await createBookingSafe(parsed.data);

    if (!result.success) {
      return NextResponse.json({ code: "SLOT_TAKEN", message: result.error }, { status: 409 });
    }

    return NextResponse.json({ success: true, reference: result.booking.reference }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ code: "SERVER_ERROR", message: "Failed to create booking" }, { status: 500 });
  }
}