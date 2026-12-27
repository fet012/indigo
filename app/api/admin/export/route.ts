// app/api/admin/export/route.ts
// Staff-only Excel (.xlsx) export of bookings with their guests (marketing list). Filters come from
// the query string (lib/exportFilters.ts): from, to, by=visit|created, status, subscribed=1.
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import "@/models/Guest"; // registers the model for populate(): without it the export fails on a fresh server
import { getSession } from "@/lib/auth";
import { bookingQuery, exportFilename, parseExportQuery } from "@/lib/exportFilters";
import { xlsxResponse, type XlsxColumn } from "@/lib/xlsx";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Same columns and order as the old CSV export.
const COLUMNS: XlsxColumn[] = [
  { header: "Reference", key: "reference", width: 14, text: true },
  { header: "Date", key: "date", width: 12 },
  { header: "Time", key: "time", width: 8 },
  { header: "Party Size", key: "partySize", width: 11 },
  { header: "Status", key: "status", width: 12 },
  { header: "Occasion", key: "occasion", width: 16 },
  { header: "First Name", key: "firstName", width: 16 },
  { header: "Last Name", key: "lastName", width: 16 },
  { header: "Email", key: "email", width: 32 },
  { header: "Phone", key: "phone", width: 18, text: true },
  { header: "Birthday", key: "birthday", width: 10, text: true },
  { header: "Unsubscribed", key: "unsubscribed", width: 13 },
  { header: "Notes", key: "notes", width: 48, wrap: true },
];

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const filters = parseExportQuery(new URL(req.url).searchParams);
  if ("error" in filters) return NextResponse.json({ message: filters.error }, { status: 400 });

  try {
    await dbConnect();
    const found: any[] = await Booking.find(bookingQuery(filters))
      .select("reference date time partySize status occasion specialRequests guestId")
      .populate("guestId", "firstName lastName email phone birthday emailOptOut")
      .sort({ date: 1, time: 1 })
      .lean();
    const bookings = filters.subscribedOnly ? found.filter((b) => b.guestId && !b.guestId.emailOptOut) : found;
    if (bookings.length === 0) {
      return NextResponse.json({ code: "NO_MATCH", message: "No reservations match these filters." }, { status: 404 });
    }

    const rows = bookings.map((b) => {
      const g = b.guestId;
      return {
        reference: String(b.reference ?? ""),
        date: b.date ?? "",
        time: b.time ?? "",
        partySize: typeof b.partySize === "number" ? b.partySize : Number(b.partySize) || null,
        status: b.status ?? "",
        occasion: b.occasion || "",
        firstName: g?.firstName || "",
        lastName: g?.lastName || "",
        email: g?.email || "",
        phone: String(g?.phone || ""),
        birthday: g?.birthday?.day ? `${g.birthday.day}/${g.birthday.month}` : "",
        unsubscribed: g?.emailOptOut ? "Yes" : "No",
        notes: b.specialRequests || "",
      };
    });
    return await xlsxResponse({ sheetName: "Marketing", filename: exportFilename(filters), columns: COLUMNS, rows });
  } catch (err) {
    console.error("[admin] export failed:", err);
    return NextResponse.json({ message: "Export failed. Please try again." }, { status: 500 });
  }
}
