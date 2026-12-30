"use client";
// Reservations for one day. Loaded days are cached in memory: revisiting a date shows it
// instantly and refreshes in the background, and the previous/next days are prefetched.
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminBooking } from "@/lib/adminBookings";
import { admin } from "@/lib/adminUi";
import { venueConfig } from "@/lib/venue.config";
import EmptyState from "@/components/admin/EmptyState";
import ExportDialog from "@/components/admin/ExportDialog";
import { useFeedback } from "@/components/admin/Feedback";
import GuestSearch from "@/components/admin/GuestSearch";
import NewReservationDialog from "@/components/admin/NewReservationDialog";
import Notice from "@/components/admin/Notice";
import PageHeader from "@/components/admin/PageHeader";
import SkeletonRows from "@/components/admin/SkeletonRows";
import StatStrip from "@/components/admin/StatStrip";
import BirthdayReward from "@/components/admin/BirthdayReward";

const STATUSES = [
  { value: "confirmed", label: "Confirmed", cls: "border-green-700 bg-green-50 text-green-900" },
  { value: "seated", label: "Seated", cls: "border-blue-700 bg-blue-50 text-blue-900" },
  { value: "completed", label: "Completed", cls: "border-gray-700 bg-gray-100 text-gray-950" },
  { value: "no_show", label: "No show", cls: "border-amber-700 bg-amber-50 text-amber-900" },
  { value: "cancelled", label: "Cancelled", cls: "border-red-700 bg-red-50 text-red-900" },
];
// Guests who are done for the day: their names step back so the ones still to come stand out.
const FINISHED = ["completed", "no_show", "cancelled"];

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

export default function ReservationsPanel({ today, initialBookings, onOpenWalkIns }: {
  today: string;
  initialBookings: AdminBooking[] | null;
  onOpenWalkIns: (email: string) => void; // a guest with no reservations was picked in the search bar
}) {
  const { confirmAction, showError } = useFeedback();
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

  // Search across all dates. `search` is the text in the bar (suggestions: GuestSearch); the table only
  // changes once staff pick a guest or press Enter (`searched`).
  const [search, setSearch] = useState("");
  const [searched, setSearched] = useState<{ label: string; query: string } | null>(null);
  const [results, setResults] = useState<AdminBooking[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  useEffect(() => {
    setResults(null);
    setSearchFailed(false);
    if (!searched) { setSearching(false); return; }
    const ctrl = new AbortController();
    setSearching(true);
    fetch(`/api/admin/bookings?${searched.query}`, { signal: ctrl.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setResults(d.bookings || []))
      .catch(() => { if (!ctrl.signal.aborted) setSearchFailed(true); })
      .finally(() => { if (!ctrl.signal.aborted) setSearching(false); });
    return () => ctrl.abort();
  }, [searched]);
  const clearSearch = () => { setSearch(""); setSearched(null); };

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
    const body = closing
      ? `Guests will see "fully booked" for this date. Existing reservations are kept, and staff can still add reservations here.`
      : `Guests will be able to book again, up to the ${venueConfig.booking.dailyCapacity}-guest limit.`;
    const action = closing ? "Stop online bookings" : "Reopen online bookings";
    if (!(await confirmAction({ title: `${action} for ${fmtDate(date)}?`, body, action, danger: closing }))) return;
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
      showError("Couldn't update online bookings. Please try again.");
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
      showError("Couldn't update the status. Please try again.");
    }
  }

  // Birthday treat redeemed: update every row (and cached day) for that guest.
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
  const inSearch = !!searched;
  const full = capacityUsed >= capacity;
  const rows = inSearch ? results ?? [] : list;
  const waiting = inSearch ? results === null : !bookings;

  return (
    <>
      {/* SEARCH: name, phone, email, reference or Guest ID, across all dates */}
      <GuestSearch
        value={search}
        onChange={(text) => { setSearch(text); if (!text.trim()) setSearched(null); }}
        today={today}
        loaded={list}
        onPick={(g) => {
          if (!g.booking) { clearSearch(); onOpenWalkIns(g.email); return; }
          setSearch(g.name);
          setSearched({ label: g.name, query: `guest=${g.guestId}` });
        }}
        onSearch={(text) => setSearched({ label: text, query: `q=${encodeURIComponent(text)}` })}
      />

      <PageHeader
        title={inSearch ? "Search results" : "Reservations"}
        sub={inSearch
          ? searching ? "Searching all dates…" : searchFailed ? "The search didn't go through." : `${rows.length}${rows.length === 50 ? "+" : ""} ${rows.length === 1 ? "match" : "matches"} for “${searched?.label}” across all dates`
          : <>{fmtDate(date)}{loading && bookings && <span className="ml-2">Updating…</span>}</>}
        action={<button onClick={() => { setNotice(""); setShowNew(true); }} className={`${admin.btn} w-full sm:w-auto`}>New reservation</button>}
      />

      {/* Which day on the left; everything else for that day on the right. */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        {inSearch ? (
          <button onClick={clearSearch} className={admin.btnOutline}>Clear search</button>
        ) : (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <button onClick={() => setDate(addDays(date, -1))} className={admin.btnIcon} aria-label="Previous day"><Arrow d="M15 19l-7-7 7-7" /></button>
            <button onClick={() => setDate(today)} disabled={date === today} className={`${admin.btnOutline} !px-4`}>Today</button>
            <button onClick={() => setDate(addDays(date, 1))} className={admin.btnIcon} aria-label="Next day"><Arrow d="M9 5l7 7-7 7" /></button>
            <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={`${admin.input} min-w-[9rem] flex-1 cursor-pointer sm:w-40 sm:flex-none`} aria-label="Pick a date" />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {!inSearch && <button onClick={() => setReloadKey((k) => k + 1)} className={admin.btnOutline}>Refresh</button>}
          <button onClick={() => setShowExport(true)} className={admin.btnOutline}>
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Export data
          </button>
          {!inSearch && (
            <button onClick={toggleOnline} disabled={!closure} aria-disabled={toggling} className={closure?.closed ? admin.btnOutline : admin.btnDanger}>
              {toggling ? "Saving…" : closure?.closed ? "Reopen online bookings" : "Stop online bookings"}
            </button>
          )}
        </div>
      </div>

      {/* ONLINE BOOKING STATUS for the selected date */}
      {!inSearch && closure?.closed && (
        <Notice tone="bad" className="mb-6">
          <p className="font-bold">Online bookings are stopped for this date.</p>
          <p className="mt-1 font-medium">
            Guests see &ldquo;fully booked&rdquo; on the website. You can still add reservations with New reservation.
            {closure.closedBy && closure.closedAt && <> Stopped by {closure.closedBy}, {fmtClock(closure.closedAt)}.</>}
          </p>
        </Notice>
      )}
      {!inSearch && !closure?.closed && bookings && full && (
        <Notice tone="warn" className="mb-6">
          <p className="font-bold">Online bookings stopped automatically: {capacityUsed} of {capacity} guests booked.</p>
          <p className="mt-1 font-medium">
            They reopen by themselves if a booking is cancelled. To keep them closed anyway, use Stop online bookings.
          </p>
        </Notice>
      )}

      {/* The region is always on the page: screen readers can miss one that arrives together with its text. */}
      <div role="status">
        {notice && <Notice key={notice} tone="good" role="none" className="mb-6 motion-safe:animate-fade-up">{notice}</Notice>}
      </div>
      {showExport && <ExportDialog onClose={closeExport} />}
      {showNew && <NewReservationDialog defaultDate={date} onClose={closeNew} onCreated={onCreated} />}

      {!inSearch && (
        <StatStrip
          stats={[
            { label: "Total bookings", value: bookings ? active.length : "–" },
            { label: "Expected covers", value: bookings ? covers : "–" },
            {
              label: "Seats left",
              value: !bookings ? "–" : closure?.closed ? "Stopped" : full ? "Full" : capacity - capacityUsed,
              suffix: bookings && !closure?.closed && !full ? `of ${capacity}` : undefined,
              // How much of the online limit is taken. The number above says the same, so it's hidden from screen readers.
              extra: (
                <span aria-hidden className="mt-3 block h-1.5 max-w-[160px] overflow-hidden rounded-full bg-desk-line">
                  <span className="block h-full rounded-full bg-indigo-500 transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${bookings ? Math.min(100, (capacityUsed / capacity) * 100) : 0}%` }} />
                </span>
              ),
            },
            { label: "Cancelled", value: bookings ? list.length - active.length : "–" },
          ]}
        />
      )}

      {/* LIST: a table from 1280px, stacked blocks below it */}
      {!inSearch && error && !bookings ? (
        <Notice tone="bad" role="alert">{error}</Notice>
      ) : inSearch && searchFailed ? (
        <Notice tone="bad" role="alert">Search isn&apos;t working right now. Check your connection and try again.</Notice>
      ) : !waiting && rows.length === 0 ? (
        inSearch
          ? <EmptyState title="No reservations match that name, phone, email or reference.">Check the spelling, or try the guest&apos;s phone number.</EmptyState>
          : <EmptyState title="No reservations found for this date.">New bookings for this day will be listed here by time.</EmptyState>
      ) : (
        <table className={admin.stackTable}>
          <thead className={admin.stackHead}>
            <tr className={admin.thead}>
              <th className={admin.th}>{inSearch ? "Date / time" : "Time"}</th>
              <th className={admin.th}>Guest</th>
              <th className={admin.th}>Contact</th>
              <th className={admin.th}>Notes</th>
              <th className={admin.th}>Status</th>
            </tr>
          </thead>
          <tbody className={admin.stackBody}>
            {waiting ? (
              <SkeletonRows cols={5} label={inSearch ? "Searching…" : "Loading reservations…"} />
            ) : (
              rows.map((b) => {
                const notes = [b.dietary?.join(", "), b.specialRequests].filter(Boolean).join(" · ");
                return (
                  <tr key={b._id} className={admin.stackRow}>
                    <td className={`${admin.stackTd} col-start-1 row-start-1 whitespace-nowrap`}>
                      <p className="text-base font-bold tabular-nums text-gray-950">{fmtTime(b.time)}</p>
                      {inSearch && (
                        <button onClick={() => { clearSearch(); setDate(b.date); }} className={admin.link}>{fmtShortDate(b.date)}</button>
                      )}
                    </td>
                    {/* Below 1280px this cell dissolves, so the reward button can sit last in the block. */}
                    <td className={`${admin.stackTd} contents xl:table-cell`}>
                      <div className="col-span-2 min-w-0">
                        <p className={`text-base font-bold [overflow-wrap:anywhere] ${FINISHED.includes(b.status) ? "text-muted" : "text-gray-950"} ${b.status === "cancelled" ? "line-through" : ""}`}>
                          {[b.guest.title, b.guest.firstName, b.guest.lastName].filter(Boolean).join(" ")}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-gray-950">
                          {b.partySize} {b.partySize === 1 ? "guest" : "guests"}{b.occasion ? ` · ${b.occasion}` : ""}
                        </p>
                      </div>
                      <div className="order-last col-span-2 empty:hidden">
                        <BirthdayReward
                          guestId={b.guest._id}
                          name={`${b.guest.firstName} ${b.guest.lastName}`.trim()}
                          status={b.guest.birthdayReward}
                          onRedeemed={markBirthdayRedeemed}
                        />
                      </div>
                    </td>
                    <td className={`${admin.stackTd} col-span-2`}>
                      <p className={admin.phone}>{b.guest.phone}</p>
                      <p className={`${admin.email} mt-0.5`}>{b.guest.email}</p>
                      <p className={admin.ref}>{b.reference}</p>
                    </td>
                    {/* Allergies and requests: shown at every screen size. */}
                    <td className={`${admin.stackTd} col-span-2 xl:min-w-[172px] xl:max-w-[260px] ${notes ? "" : "hidden xl:table-cell"}`}>
                      {notes ? <p className={`${admin.note} break-words`}>{notes}</p> : <span className="text-muted">—</span>}
                    </td>
                    <td className={`${admin.stackTd} col-start-2 row-start-1`}>
                      <span className="relative inline-block">
                        <select
                          value={b.status}
                          onChange={(e) => updateStatus(b._id, e.target.value)}
                          className={`h-11 cursor-pointer appearance-none rounded-full border pl-4 pr-9 text-base font-semibold outline-none transition-colors duration-200 md:text-sm ${STATUSES.find((st) => st.value === b.status)?.cls ?? ""}`}
                          aria-label={`Status for ${b.guest.firstName} ${b.guest.lastName}`}
                        >
                          {STATUSES.map((st) => <option key={st.value} value={st.value} className="bg-white text-gray-950">{st.label}</option>)}
                        </select>
                        <svg className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-950" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      )}
      {!inSearch && error && bookings && <Notice tone="bad" role="alert" className="mt-4">{error}</Notice>}
    </>
  );
}
