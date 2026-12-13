// lib/csv.ts
// CSV helpers for the staff exports. Guest-entered text ends up in Excel / Google Sheets,
// so cells are quoted properly and anything that looks like a formula is neutralised.

export function csvCell(value: unknown): string {
  let s = value == null ? "" : String(value);
  // Stop spreadsheet apps treating guest-entered text as a formula (keep "+234..." phone numbers).
  if (/^[=+\-@\t\r]/.test(s) && !/^\+\d+$/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Header row + data rows, CRLF line endings, with a BOM so Excel reads accents correctly. */
export function toCsv(headers: string[], rows: unknown[][]): string {
  return "﻿" + [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\r\n");
}
