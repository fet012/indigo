// app/api/admin/export/route.ts
// Staff-only CSV of every booking with its guest (marketing list).
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import { getSession } from "@/lib/auth";
import { toCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const bookings = await Booking.find({}).populate("guestId").lean();

    const headers = ["Reference", "Date", "Time", "Party Size", "Status", "Occasion", "First Name", "Last Name", "Email", "Phone", "Birthday", "Unsubscribed", "Notes"];
    const rows = bookings.map((b: any) => [
      b.reference,
      b.date,
      b.time,
      b.partySize,
      b.status,
      b.occasion || "",
      b.guestId?.firstName || "",
      b.guestId?.lastName || "",
      b.guestId?.email || "",
      b.guestId?.phone || "",
      b.guestId?.birthday?.day ? `${b.guestId.birthday.day}/${b.guestId.birthday.month}` : "",
      b.guestId?.emailOptOut ? "Yes" : "No",
      b.specialRequests || "", // quoted by toCsv: commas, quotes and line breaks are kept intact
    ]);

    return new NextResponse(toCsv(headers, rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="indigo-marketing-export.csv"`,
      },
    });
  } catch (err) {
    console.error("[admin] export failed:", err);
    return NextResponse.json({ message: "Export failed. Please try again." }, { status: 500 });
  }
}
