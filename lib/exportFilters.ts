// lib/exportFilters.ts — filters for the reservations Excel export, shared by the dialog
// (components/admin/ExportDialog.tsx) and GET /api/admin/export. All dates are Lagos calendar days.
export const EXPORT_STATUSES = ["confirmed", "seated", "completed", "no_show", "cancelled"] as const;
export type ExportStatus = (typeof EXPORT_STATUSES)[number];

/** Which date the period applies to: the day of the reservation, or the day it was made. */
export type ExportDateField = "visit" | "created";

export type ExportFilters = {
  from?: string; // YYYY-MM-DD, inclusive
  to?: string; // YYYY-MM-DD, inclusive
  by: ExportDateField;
  statuses: ExportStatus[]; // empty = every status
  subscribedOnly: boolean; // leave out guests who unsubscribed from marketing email
};

const LAGOS_OFFSET_MS = 60 * 60 * 1000; // WAT, UTC+1, no DST

export const lagosDate = (at = new Date()) => new Date(at.getTime() + LAGOS_OFFSET_MS).toISOString().slice(0, 10);

export function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "2026-02" → { from: "2026-02-01", to: "2026-02-28" } */
export function monthBounds(month: string) {
  const [y, m] = month.split("-").map(Number);
  return { from: `${month}-01`, to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) };
}

export function isDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function toExportQuery(f: ExportFilters) {
  const q = new URLSearchParams({ by: f.by });
  if (f.from) q.set("from", f.from);
  if (f.to) q.set("to", f.to);
  if (f.statuses.length) q.set("status", f.statuses.join(","));
  if (f.subscribedOnly) q.set("subscribed", "1");
  return q.toString();
}

/** The filters, or a message saying what is wrong. Never falls back to "everything" on a bad value. */
export function parseExportQuery(q: URLSearchParams): ExportFilters | { error: string } {
  const from = q.get("from") || undefined;
  const to = q.get("to") || undefined;
  if ((from && !isDate(from)) || (to && !isDate(to))) return { error: "Pick a valid date." };
  if (from && to && from > to) return { error: "The start date must be before the end date." };
  const by = q.get("by") || "visit";
  if (by !== "visit" && by !== "created") return { error: "Invalid date filter." };
  const statuses = (q.get("status") || "").split(",").filter(Boolean);
  if (statuses.some((s) => !(EXPORT_STATUSES as readonly string[]).includes(s))) return { error: "Invalid status filter." };
  return { from, to, by, statuses: statuses as ExportStatus[], subscribedOnly: q.get("subscribed") === "1" };
}

/** MongoDB filter on Booking (the unsubscribed check is on Guest, so the route does that one). */
export function bookingQuery({ from, to, by, statuses }: ExportFilters): Record<string, unknown> {
  const query: Record<string, unknown> = {};
  if (from || to) {
    if (by === "visit") {
      query.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) }; // stored as YYYY-MM-DD text
    } else {
      query.createdAt = {
        ...(from && { $gte: new Date(`${from}T00:00:00+01:00`) }),
        ...(to && { $lt: new Date(`${addDays(to, 1)}T00:00:00+01:00`) }),
      };
    }
  }
  if (statuses.length) query.status = { $in: statuses };
  return query;
}

export function exportFilename({ from, to }: ExportFilters) {
  const period = from && to ? (from === to ? from : `${from}-to-${to}`) : from ? `from-${from}` : to ? `until-${to}` : "all";
  return `indigo-reservations-${period}.xlsx`;
}
