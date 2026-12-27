"use client";
// "Export data": choose which reservations go into the Excel file (GET /api/admin/export).
import { useEffect, useRef, useState } from "react";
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

const label = "text-sm font-semibold text-gray-900";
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
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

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
    <div className={`fixed inset-0 z-50 flex items-start justify-center overflow-y-auto ${admin.scrim} p-4`} onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        onSubmit={download}
        onClick={(e) => e.stopPropagation()}
        className={`${admin.card} ${admin.dialog} my-8 w-full max-w-xl p-5 font-admin text-gray-950`}
      >
        <div className="flex items-center justify-between">
          <h2 id="export-title" className="text-xl font-bold">Export reservations</h2>
          <button ref={closeBtn} type="button" onClick={onClose} className={admin.btnOutline}>Close</button>
        </div>

        <fieldset className="mt-5">
          <legend className={label}>Period</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {PERIODS.map((p) => (
              <button key={p.key} type="button" aria-pressed={period === p.key} onClick={() => { setPeriod(p.key); setError(""); }} className={admin.chip(period === p.key)}>
                {p.label}
              </button>
            ))}
          </div>
          {period === "month" && (
            <label className={`${label} mt-3 block`}>
              Month
              <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} pattern="\d{4}-\d{2}" placeholder="YYYY-MM" className={`${admin.input} mt-1 block`} />
            </label>
          )}
          {period === "custom" && (
            <div className="mt-3 flex flex-wrap gap-3">
              <label className={label}>
                From
                <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={`${admin.input} mt-1 block`} />
              </label>
              <label className={label}>
                To
                <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={`${admin.input} mt-1 block`} />
              </label>
            </div>
          )}
          {!incomplete && (
            <p className="mt-2 text-sm font-medium text-gray-700">
              {range.from && range.to ? (range.from === range.to ? fmt(range.from) : `${fmt(range.from)} to ${fmt(range.to)}`) : range.from ? `From ${fmt(range.from)}` : "Every reservation"}
            </p>
          )}
        </fieldset>

        {period !== "all" && period !== "upcoming" && (
          <fieldset className="mt-5">
            <legend className={label}>Use the date</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" aria-pressed={by === "visit"} onClick={() => setBy("visit")} className={admin.chip(by === "visit")}>Of the reservation</button>
              <button type="button" aria-pressed={by === "created"} onClick={() => setBy("created")} className={admin.chip(by === "created")}>The booking was made</button>
            </div>
          </fieldset>
        )}

        <fieldset className="mt-5">
          <legend className={label}>Status</legend>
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

        <label className="mt-5 flex cursor-pointer items-start gap-2 text-sm font-semibold text-gray-900">
          <input type="checkbox" checked={subscribedOnly} onChange={(e) => setSubscribedOnly(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#4C01A0]" />
          Leave out guests who unsubscribed from emails
        </label>

        {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className={`${admin.btn} mt-5 w-full`}>{busy ? "Preparing…" : "Download Excel"}</button>
      </form>
    </div>
  );
}
