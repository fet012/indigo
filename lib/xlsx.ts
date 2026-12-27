// lib/xlsx.ts (server only) — Excel (.xlsx) downloads for the staff exports.
// `text` columns (phone, birthday, IDs) are stored as text ("@") so Excel shows them exactly
// (+2347089387489, 16/5) instead of scientific notation or dates.
// Cell values are written as plain values (never formulas), so guest-entered text can't run as one.
import { NextResponse } from "next/server";
import ExcelJS from "exceljs";

export type XlsxColumn = { header: string; key: string; width: number; text?: boolean; wrap?: boolean };

export async function xlsxResponse(opts: {
  sheetName: string;
  filename: string;
  columns: XlsxColumn[];
  rows: Record<string, string | number | null>[];
}) {
  const { sheetName, filename, columns, rows } = opts;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Indigo by Fortys";
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(sheetName, { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = columns.map(({ header, key, width }) => ({ header, key, width }));
  sheet.addRows(rows);

  // Text columns: "@" format on every cell (header included) so Excel never converts them.
  columns.forEach((col, i) => {
    const column = sheet.getColumn(i + 1);
    if (col.text) column.numFmt = "@";
    if (col.wrap) column.alignment = { wrapText: true, vertical: "top" };
  });

  const header = sheet.getRow(1);
  header.font = { bold: true };
  header.alignment = { vertical: "middle" };
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
