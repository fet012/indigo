// app/api/admin/export/route.ts
// Staff-only Excel (.xlsx) export of every booking with its guest (marketing list).
// Phone, Birthday and Reference are stored as text ("@") so Excel shows them exactly
// (+2347089387489, 16/5) instead of scientific notation or dates. Party Size stays a number.
// Cell values are written as plain values (never formulas), so guest-entered text can't run as one.
import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// Same columns and order as the old CSV export.
const COLUMNS: { header: string; key: string; width: number; text?: boolean; wrap?: boolean }[] = [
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

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const bookings = await Booking.find({}).populate("guestId").lean();

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Indigo by Fortys";
    workbook.created = new Date();
    const sheet = workbook.addWorksheet("Marketing", { views: [{ state: "frozen", ySplit: 1 }] });

    sheet.columns = COLUMNS.map(({ header, key, width }) => ({ header, key, width }));

    for (const b of bookings as any[]) {
      const g = b.guestId;
      sheet.addRow({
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
      });
    }

    // Text columns: "@" format on every cell (header included) so Excel never converts them.
    COLUMNS.forEach((col, i) => {
      const column = sheet.getColumn(i + 1);
      if (col.text) column.numFmt = "@";
      if (col.wrap) column.alignment = { wrapText: true, vertical: "top" };
    });

    const header = sheet.getRow(1);
    header.font = { bold: true };
    header.alignment = { vertical: "middle" };
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNS.length } };

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer as ArrayBuffer, {
      headers: {
        "Content-Type": XLSX_TYPE,
        "Content-Disposition": `attachment; filename="indigo-marketing-export.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[admin] export failed:", err);
    return NextResponse.json({ message: "Export failed. Please try again." }, { status: 500 });
  }
}
