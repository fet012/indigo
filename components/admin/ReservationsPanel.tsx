"use client";
// Reservations for one day. Loaded days are cached in memory: revisiting a date shows it
// instantly and refreshes in the background, and the previous/next days are prefetched.
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminBooking } from "@/lib/adminBookings";
import { admin } from "@/lib/adminUi";
import { venueConfig } from "@/lib/venue.config";
import ExportDialog from "@/components/admin/ExportDialog";
import NewReservationDialog from "@/components/admin/NewReservationDialog";
import SkeletonRows from "@/components/admin/SkeletonRows";
import BirthdayReward from "@/components/admin/BirthdayReward";

const STATUSES = [
  { value: "confirmed", label: "Confirmed", cls: "border-green-300 bg-green-50 text-green-900" },
  { value: "seated", label: "Seated", cls: "border-blue-300 bg-blue-50 text-blue-900" },
  { value: "completed", label: "Completed", cls: "border-gray-300 bg-gray-100 text-gray-950" },
  { value: "no_show", label: "No show", cls: "border-amber-300 bg-amber-50 text-amber-900" },
  { value: "cancelled", label: "Cancelled", cls: "border-red-300 bg-red-50 text-red-900" },
];

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const fmtDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const fmtShortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });
const fmtTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

const Arrow = ({ d }: { d: string }) => (
  <svg className="h-5 w-4" fill="none" stroke="currentColor" strokeWidth="2.25" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

type Closure = { date: string; closed: boolean; closedBy?: string; closedAt?: string };

const fmtClock = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function ReservationsPanel({ today, initialBookings }: { today: string; initialBookings: AdminBooking[] | null }) {
  const cache = useRef(new Map<string, AdminBooking[]>(initialBookings ? [[today, initialBookings]] : []));
  const [date, setDate] = useState(today);
  const [bookings, setBookings] = useState<AdminBooking[] | null>(initialBookings);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const skipFirstFetch = useRef(initialBookings !== null);
  const [showNew, setShowNew] = useState(false);
  const [notice, setNotice] = useState("");
  const [showExport, setShowExport] = useState(false);
  const closeExport = useCallback(() => setShowExport(false), []);
  const closeNew = useCallback(() => setShowNew(false), []);

  // Search by phone, reference or email across all dates (server-side, debounced).
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<AdminBooking[] | null>(null);
  const [searching, setSearching] = useState(false);
  const searchTerm = search.trim();
  useEffect(() => {
    if (searchTerm.length < 3) { setResults(null); setSearching(false); return; }
    const ctrl = new AbortController();
    setSearching(true);
    const t = setTimeout(() => {
      fetch(`/api/admin/bookings?q=${encodeURIComponent(searchTerm)}`, { signal: ctrl.signal, cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d) => setResults(d.bookings || []))
        .catch(() => { if (!ctrl.signal.aborted) setResults([]); })
        .finally(() => { if (!ctrl.signal.aborted) setSearching(false); });
    }, 300);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [searchTerm]);

  function onCreated(createdDate: string, reference: string) {
    setShowNew(false);
    setNotice(`Reservation ${reference} saved.`);
    cache.current.delete(createdDate);
    setDate(createdDate);
    setReloadKey((k) => k + 1);
  }

  const fetchDay = useCallback(async (d: string, signal?: AbortSignal) => {
    const res = await fetch(`/api/admin/bookings?date=${d}`, { signal, cache: "no-store" });
    if (res.status === 401) {
      window.location.href = "/admin/login";
      throw new Error("unauthorized");
    }
    if (!res.ok) throw new Error("failed");
    const list: AdminBooking[] = (await res.json()).bookings || [];
    cache.current.set(d, list);
    return list;
  }, []);

  useEffect(() => {
    const prefetchNeighbours = () =>
      [addDays(date, -1), addDays(date, 1)].forEach((d) => {
        if (!cache.current.has(d)) fetchDay(d).catch(() => {});
      });

    // Today's list came with the page: no request needed, just warm the neighbours.
    if (skipFirstFetch.current) {
      skipFirstFetch.current = false;
      prefetchNeighbours();
      return;
    }

    const ctrl = new AbortController();
    setBookings(cache.current.get(date) ?? null); // cached = instant, then refreshed below
    setError("");
    setLoading(true);
    fetchDay(date, ctrl.signal)
      .then((list) => {
        setBookings(list);
        prefetchNeighbours();
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setError("Couldn't load reservations. Check your connection and try again.");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort(); // a newer date wins; stale responses are dropped
  }, [date, reloadKey, fetchDay]);

  // "Stop online bookings" switch for the selected date (see /api/admin/closures).
  const [closure, setClosure] = useState<Closure | null>(null);
  const [toggling, setToggling] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    setClosure(null);
    fetch(`/api/admin/closures?date=${date}`, { signal: ctrl.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setClosure(d))
      .catch(() => {});
    return () => ctrl.abort();
  }, [date, reloadKey]);

  async function toggleOnline() {
    if (!closure || toggling) return;
    const closing = !closure.closed;
    const question = closing
      ? `Stop online bookings for ${fmtDate(date)}?\n\nGuests will see "fully booked" for this date. Existing reservations are kept, and staff can still add reservations here.`
      : `Reopen online bookings for ${fmtDate(date)}?\n\nGuests will be able to book again, up to the ${venueConfig.booking.dailyCapacity}-guest limit.`;
    if (!window.confirm(question)) return;
    setToggling(true);
    try {
      const res = await fetch("/api/admin/closures", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, closed: closing }),
      });
      if (res.status === 401) { window.location.href = "/admin/login"; return; }
      if (!res.ok) throw new Error();
      setClosure(await res.json());
      setNotice(closing ? `Online bookings stopped for ${fmtShortDate(date)}.` : `Online bookings reopened for ${fmtShortDate(date)}.`);
    } catch {
      alert("Couldn't update online bookings. Please try again.");
    } finally {
      setToggling(false);
    }
  }

  async function updateStatus(id: string, status: string) {
    const prev = [...(bookings ?? []), ...(results ?? [])].find((b) => b._id === id)?.status;
    const setStatus = (value: string) => {
      const apply = (list: AdminBooking[] | null) => list?.map((b) => (b._id === id ? { ...b, status: value } : b)) ?? null;
      setBookings(apply);
      setResults(apply);
      cache.current.forEach((list, d) => cache.current.set(d, apply(list)!));
    };
    setStatus(status);
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
    } catch {
      if (prev) setStatus(prev);
      alert("Couldn't update the status. Please try again.");
    }
  }

  // Birthday appetizer redeemed: update every row (and cached day) for that guest.
  function markBirthdayRedeemed(guestId: string) {
    const apply = (l: AdminBooking[] | null) =>
      l?.map((b) => (b.guest._id === guestId ? { ...b, guest: { ...b.guest, birthdayReward: "redeemed" as const } } : b)) ?? null;
    setBookings(apply);
    setResults(apply);
    cache.current.forEach((l, d) => cache.current.set(d, apply(l)!));
  }

  const list = bookings ?? [];
  const active = list.filter((b) => b.status !== "cancelled");
  const covers = active.reduce((sum, b) => sum + b.partySize, 0);
  // Same rule as the online booking limit: only "confirmed" and "seated" use capacity.
  const capacity = venueConfig.booking.dailyCapacity;
  const capacityUsed = list.filter((b) => b.status === "confirmed" || b.status === "seated").reduce((sum, b) => sum + b.partySize, 0);
  const inSearch = searchTerm.length >= 3;
  const rows = inSearch ? results ?? [] : list;

  return (
    <>
      {/* SEARCH: phone, reference or email, across all dates */}
      <div className="relative mb-6">
        <svg className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
        </svg>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by phone number, reference code (IND-…) or email"
          aria-label="Search reservations by phone, reference or email"
          className={`${admin.input} w-full py-3.5 pl-12 text-base`}
        />
      </div>

      {/* HEADER */}
      <div className="mb-6 flex flex-col justify-between gap-4 2xl:flex-row 2xl:items-center">
        <div>
          <h2 className={admin.h2}>{inSearch ? "Search results" : "Reservations"}</h2>
          <p className={admin.sub}>
            {inSearch
              ? searching ? "Searching all dates…" : `${rows.length}${rows.length === 50 ? "+" : ""} ${rows.length === 1 ? "match" : "matches"} for “${searchTerm}” across all dates`
              : <>{fmtDate(date)}{loading && bookings && <span className="ml-2 font-medium text-gray-700">Updating…</span>}</>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {inSearch ? (
            <button onClick={() => setSearch("")} className={admin.btnOutline}>Clear search</button>
          ) : (
            <>
              <button onClick={() => setDate(addDays(date, -1))} className={admin.btnOutline} aria-label="Previous day"><Arrow d="M15 19l-7-7 7-7" /></button>
              <button onClick={() => setDate(today)} disabled={date === today} className={admin.btnOutline}>Today</button>
              <button onClick={() => setDate(addDays(date, 1))} className={admin.btnOutline} aria-label="Next day"><Arrow d="M9 5l7 7-7 7" /></button>
              <div className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2">
                <span className="text-sm font-semibold text-gray-900">Date:</span>
                <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="cursor-pointer border-none bg-transparent text-sm font-semibold text-gray-950 outline-none" aria-label="Pick a date" />
              </div>
              <button onClick={() => setReloadKey((k) => k + 1)} className={admin.btnOutline}>Refresh</button>
            </>
          )}
          <button onClick={() => setShowExport(true)} className={admin.btnOutline}>
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Export data
          </button>
          {!inSearch && (
            <button
              onClick={toggleOnline}
              disabled={!closure || toggling}
              className={
                closure?.closed
                  ? "inline-flex items-center justify-center gap-2 rounded-lg border border-green-700 bg-white px-3 py-2.5 text-sm font-semibold text-green-800 transition-colors hover:bg-green-50 disabled:opacity-50"
                  : "inline-flex items-center justify-center gap-2 rounded-lg border border-red-700 bg-white px-3 py-2.5 text-sm font-semibold text-red-800 transition-colors hover:bg-red-50 disabled:opacity-50"
              }
            >
              {toggling ? "Saving…" : closure?.closed ? "Reopen online bookings" : "Stop online bookings"}
            </button>
          )}
          <button onClick={() => { setNotice(""); setShowNew(true); }} className={admin.btn}>+ New Reservation</button>
        </div>
      </div>

      {/* ONLINE BOOKING STATUS for the selected date */}
      {!inSearch && closure?.closed && (
        <div role="status" className="mb-6 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-bold">Online bookings are stopped for this date.</p>
          <p className="mt-1 font-medium">
            Guests see &ldquo;fully booked&rdquo; on the website. You can still add reservations with + New Reservation.
            {closure.closedBy && closure.closedAt && <> Stopped by {closure.closedBy}, {fmtClock(closure.closedAt)}.</>}
          </p>
        </div>
      )}
      {!inSearch && !closure?.closed && bookings && capacityUsed >= capacity && (
        <div role="status" className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-bold">Online bookings stopped automatically: {capacityUsed} of {capacity} guests booked.</p>
          <p className="mt-1 font-medium">
            They reopen by themselves if a booking is cancelled. To keep them closed anyway, use Stop online bookings.
          </p>
        </div>
      )}

      {notice && <p role="status" key={notice} className="motion-safe:animate-fade-up mb-6 rounded-lg border border-green-300 bg-green-50 p-3 text-sm font-semibold text-green-900">{notice}</p>}
      {showExport && <ExportDialog onClose={closeExport} />}
      {showNew && <NewReservationDialog defaultDate={date} onClose={closeNew} onCreated={onCreated} />}

      {/* STATS */}
      {!inSearch && (
        <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: "Total Bookings", value: active.length },
            { label: "Expected Covers", value: covers },
            { label: `Seats Left (of ${capacity})`, value: closure?.closed ? "Stopped" : capacityUsed >= capacity ? "Full" : capacity - capacityUsed },
            { label: "Cancelled", value: list.length - active.length },
          ].map((st) => (
            <div key={st.label} className={`${admin.card} p-4 md:p-5`}>
              <p className={admin.statLabel}>{st.label}</p>
              <p className={admin.statValue}>{bookings ? st.value : "–"}</p>
            </div>
          ))}
        </div>
      )}

      {/* TABLE */}
      <div className={`${admin.card} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className={admin.thead}>
                <th className={admin.th}>{inSearch ? "Date / Time" : "Time"}</th>
                <th className={admin.th}>Guest</th>
                <th className={`${admin.th} hidden md:table-cell`}>Contact</th>
                <th className={`${admin.th} hidden lg:table-cell`}>Notes</th>
                <th className={admin.th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-sm">
              {inSearch && searching && results === null ? (
                <SkeletonRows cols={5} label="Searching…" />
              ) : !inSearch && error && !bookings ? (
                <tr><td colSpan={5} className="p-8 text-center font-semibold text-red-700">{error}</td></tr>
              ) : !inSearch && !bookings ? (
                <SkeletonRows cols={5} label="Loading reservations…" />
              ) : rows.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center font-semibold text-gray-900">
                  {inSearch ? "No reservations match that phone, reference or email." : "No reservations found for this date."}
                </td></tr>
              ) : (
                rows.map((b) => (
                  <tr key={b._id} className={`transition-colors hover:bg-gray-50 ${b.status === "cancelled" ? "bg-gray-50" : ""}`}>
                    <td className={`${admin.td} whitespace-nowrap`}>
                      <p className="text-[15px] font-bold text-gray-950">{fmtTime(b.time)}</p>
                      {inSearch && (
                        <button onClick={() => { setSearch(""); setDate(b.date); }} className="mt-0.5 text-xs font-semibold text-[#4C01A0] underline underline-offset-2">
                          {fmtShortDate(b.date)}
                        </button>
                      )}
                    </td>
                    <td className={admin.td}>
                      <p className={`text-[15px] font-bold text-gray-950 ${b.status === "cancelled" ? "line-through" : ""}`}>
                        {[b.guest.title, b.guest.firstName, b.guest.lastName].filter(Boolean).join(" ")}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-gray-900">
                        {b.partySize} {b.partySize === 1 ? "Guest" : "Guests"}{b.occasion ? ` · ${b.occasion}` : ""}
                      </p>
                      {/* On small screens the Contact column is hidden: show the details here instead. */}
                      <div className="mt-1 md:hidden">
                        <p className={admin.phone}>{b.guest.phone}</p>
                        <p className={admin.email}>{b.guest.email}</p>
                        <p className={admin.ref}>{b.reference}</p>
                      </div>
                      <BirthdayReward
                        guestId={b.guest._id}
                        name={`${b.guest.firstName} ${b.guest.lastName}`.trim()}
                        status={b.guest.birthdayReward}
                        onRedeemed={markBirthdayRedeemed}
                      />
                    </td>
                    <td className={`${admin.td} hidden md:table-cell`}>
                      <p className={admin.phone}>{b.guest.phone}</p>
                      <p className={`${admin.email} mt-0.5`}>{b.guest.email}</p>
                      <p className={admin.ref}>{b.reference}</p>
                    </td>
                    <td className={`${admin.td} hidden max-w-[260px] lg:table-cell`}>
                      {b.specialRequests || b.dietary ? (
                        <p className="inline-block rounded bg-[#F1EAFA] px-2 py-1 text-sm font-semibold text-[#2D014F]">
                          {[b.dietary?.join(", "), b.specialRequests].filter(Boolean).join(" · ")}
                        </p>
                      ) : (
                        <span className="text-gray-600">—</span>
                      )}
                    </td>
                    <td className={admin.td}>
                      <select
                        value={b.status}
                        onChange={(e) => updateStatus(b._id, e.target.value)}
                        className={`min-h-[40px] w-[6.75rem] cursor-pointer rounded-lg border px-1.5 md:w-auto md:px-2 text-sm font-bold outline-none transition-colors duration-200 focus:ring-2 focus:ring-[#4C01A0] ${STATUSES.find((st) => st.value === b.status)?.cls ?? ""}`}
                        aria-label={`Status for ${b.guest.firstName} ${b.guest.lastName}`}
                      >
                        {STATUSES.map((st) => <option key={st.value} value={st.value}>{st.label}</option>)}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      {!inSearch && error && bookings && <p className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
    </>
  );
}
