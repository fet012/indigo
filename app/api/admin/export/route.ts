// app/api/admin/export/route.ts
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  await dbConnect();
  
  // Fetch ALL bookings with populated guest data
  const bookings = await Booking.find({}).populate("guestId").lean();

  // Build CSV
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
    (b.specialRequests || "").replace(/,/g, ";") // Escape commas
  ]);

  const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");

  return new NextResponse(csvContent, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="indigo-marketing-export.csv"`,
    },
  });
}