"use client";
// "Export data": choose which reservations go into the Excel file (GET /api/admin/export).
import { useState } from "react";
import Dialog, { DialogHeader } from "@/components/admin/Dialog";
import Notice from "@/components/admin/Notice";
import { admin } from "@/lib/adminUi";
import { downloadExport } from "@/lib/download";
import {
  EXPORT_STATUSES, addDays, lagosDate, monthBounds, toExportQuery,
  type ExportDateField, type ExportFilters, type ExportStatus,
} from "@/lib/exportFilters";

const PERIODS = [
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "month", label: "Month" },
  { key: "custom", label: "Custom dates" },
  { key: "upcoming", label: "Upcoming" },
  { key: "all", label: "All time" },
] as const;
type Period = (typeof PERIODS)[number]["key"];

const STATUS_LABELS: Record<ExportStatus, string> = {
  confirmed: "Confirmed", seated: "Seated", completed: "Completed", no_show: "No show", cancelled: "Cancelled",
};

// On a wrapper, because a fieldset draws its own border through the legend.
const GROUP = "mt-5 border-t border-desk-line pt-5";
const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });

export default function ExportDialog({ onClose }: { onClose: () => void }) {
  const [today] = useState(() => lagosDate());
  const [period, setPeriod] = useState<Period>("7d");
  const [month, setMonth] = useState(today.slice(0, 7));
  const [from, setFrom] = useState(addDays(today, -6));
  const [to, setTo] = useState(today);
  const [by, setBy] = useState<ExportDateField>("visit");
  const [statuses, setStatuses] = useState<ExportStatus[]>([]);
  const [subscribedOnly, setSubscribedOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const range: { from?: string; to?: string } =
    period === "today" ? { from: today, to: today }
    : period === "7d" ? { from: addDays(today, -6), to: today }
    : period === "30d" ? { from: addDays(today, -29), to: today }
    : period === "month" ? (month ? monthBounds(month) : {})
    : period === "custom" ? { from, to }
    : period === "upcoming" ? { from: today }
    : {};

  // "Upcoming" only makes sense for the day of the reservation.
  const dateField: ExportDateField = period === "upcoming" ? "visit" : by;
  const incomplete = (period === "month" && !month) || (period === "custom" && (!from || !to));

  async function download(e: React.FormEvent) {
    e.preventDefault();
    if (incomplete) { setError(period === "month" ? "Pick a month." : "Pick a start and an end date."); return; }
    const filters: ExportFilters = { ...range, by: dateField, statuses, subscribedOnly };
    setBusy(true);
    setError("");
    const problem = await downloadExport(`/api/admin/export?${toExportQuery(filters)}`);
    setBusy(false);
    if (problem) setError(problem);
    else onClose();
  }

  return (
    <Dialog labelledBy="export-title" onClose={onClose}>
      <form onSubmit={download}>
        <DialogHeader id="export-title" title="Export reservations" onClose={onClose} />

        <fieldset className="mt-5">
          <legend className={admin.label}>Period</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {PERIODS.map((p) => (
              <button key={p.key} type="button" aria-pressed={period === p.key} onClick={() => { setPeriod(p.key); setError(""); }} className={admin.chip(period === p.key)}>
                {p.label}
              </button>
            ))}
          </div>
          {period === "month" && (
            <label className={`${admin.label} mt-3`}>
              Month
              <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} pattern="\d{4}-\d{2}" placeholder="YYYY-MM" className={`${admin.input} mt-1 block`} />
            </label>
          )}
          {period === "custom" && (
            <div className="mt-3 flex flex-wrap gap-3">
              <label className={admin.label}>
                From
                <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={`${admin.input} mt-1 block`} />
              </label>
              <label className={admin.label}>
                To
                <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={`${admin.input} mt-1 block`} />
              </label>
            </div>
          )}
          {!incomplete && (
            <p className="mt-2 text-sm font-medium text-muted">
              {range.from && range.to ? (range.from === range.to ? fmt(range.from) : `${fmt(range.from)} to ${fmt(range.to)}`) : range.from ? `From ${fmt(range.from)}` : "Every reservation"}
            </p>
          )}
        </fieldset>

        {period !== "all" && period !== "upcoming" && (
          <div className={GROUP}>
            <fieldset>
              <legend className={admin.label}>Use the date</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" aria-pressed={by === "visit"} onClick={() => setBy("visit")} className={admin.chip(by === "visit")}>Of the reservation</button>
                <button type="button" aria-pressed={by === "created"} onClick={() => setBy("created")} className={admin.chip(by === "created")}>The booking was made</button>
              </div>
            </fieldset>
          </div>
        )}

        <div className={GROUP}>
          <fieldset>
            <legend className={admin.label}>Status</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" aria-pressed={!statuses.length} onClick={() => setStatuses([])} className={admin.chip(!statuses.length)}>All</button>
              {EXPORT_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={statuses.includes(s)}
                  onClick={() => setStatuses((x) => (x.includes(s) ? x.filter((v) => v !== s) : [...x, s]))}
                  className={admin.chip(statuses.includes(s))}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <label className="mt-5 flex min-h-[44px] cursor-pointer items-center gap-3 border-t border-desk-line pt-4 text-sm font-semibold text-gray-950">
          <input type="checkbox" checked={subscribedOnly} onChange={(e) => setSubscribedOnly(e.target.checked)} className="h-5 w-5 shrink-0 accent-indigo-500" />
          Leave out guests who unsubscribed from emails
        </label>

        {error && <Notice tone="bad" role="alert" className="mt-4">{error}</Notice>}
        <button type="submit" disabled={busy} className={`${admin.btn} mt-5 w-full`}>{busy ? "Preparing…" : "Download Excel"}</button>
      </form>
    </Dialog>
  );
}
