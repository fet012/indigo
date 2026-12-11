"use client";
// Reservations for one day. Loaded days are cached in memory: revisiting a date shows it
// instantly and refreshes in the background, and the previous/next days are prefetched.
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminBooking } from "@/lib/adminBookings";
import { admin } from "@/lib/adminUi";
import { venueConfig } from "@/lib/venue.config";
import NewReservationDialog from "@/components/admin/NewReservationDialog";

const STATUSES = [
  { value: "confirmed", label: "Confirmed", cls: "text-green-800" },
  { value: "seated", label: "Seated", cls: "text-blue-800" },
  { value: "completed", label: "Completed", cls: "text-black" },
  { value: "no_show", label: "No show", cls: "text-amber-800" },
  { value: "cancelled", label: "Cancelled", cls: "text-red-800" },
];

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const fmtDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const fmtTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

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
  const closeNew = useCallback(() => setShowNew(false), []);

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

  async function updateStatus(id: string, status: string) {
    const before = bookings;
    const apply = (list: AdminBooking[] | null) => list?.map((b) => (b._id === id ? { ...b, status } : b)) ?? null;
    setBookings(apply);
    const after = apply(cache.current.get(date) ?? null);
    if (after) cache.current.set(date, after);
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setBookings(before);
      if (before) cache.current.set(date, before);
      alert("Couldn't update the status. Please try again.");
    }
  }

  const list = bookings ?? [];
  const active = list.filter((b) => b.status !== "cancelled");
  const covers = active.reduce((sum, b) => sum + b.partySize, 0);
  // Same rule as the online booking limit: only "confirmed" and "seated" use capacity.
  const capacity = venueConfig.booking.dailyCapacity;
  const capacityUsed = list.filter((b) => b.status === "confirmed" || b.status === "seated").reduce((sum, b) => sum + b.partySize, 0);

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className={admin.h2}>Reservations</h2>
          <p className="mt-1 text-base font-semibold text-gray-900">
            {fmtDate(date)}
            {loading && bookings && <span className="ml-2 text-sm font-medium text-gray-700">Updating…</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setDate(addDays(date, -1))} className={admin.btnOutline} aria-label="Previous day">‹ Prev</button>
          <button onClick={() => setDate(today)} disabled={date === today} className={admin.btnOutline}>Today</button>
          <button onClick={() => setDate(addDays(date, 1))} className={admin.btnOutline} aria-label="Next day">Next ›</button>
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={admin.input} aria-label="Pick a date" />
          <button onClick={() => setReloadKey((k) => k + 1)} className={admin.btnOutline}>Refresh</button>
          <a href="/api/admin/export" className={admin.btnOutline}>Export CSV</a>
          <button onClick={() => { setNotice(""); setShowNew(true); }} className={admin.btn}>+ New reservation</button>
        </div>
      </div>

      {notice && <p role="status" className="mb-4 rounded-md border border-green-300 bg-green-50 p-3 text-sm font-semibold text-green-900">{notice}</p>}
      {showNew && <NewReservationDialog defaultDate={date} onClose={closeNew} onCreated={onCreated} />}

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Bookings", value: active.length },
          { label: "Covers", value: covers },
          { label: `Online limit (${capacity}/day)`, value: capacityUsed >= capacity ? `Full · ${capacityUsed}` : `${capacity - capacityUsed} left` },
          { label: "Cancelled", value: list.length - active.length },
        ].map((s) => (
          <div key={s.label} className={`${admin.card} px-4 py-3`}>
            <p className="text-sm font-semibold text-gray-800">{s.label}</p>
            <p className="mt-1 text-2xl font-bold">{bookings ? s.value : "–"}</p>
          </div>
        ))}
      </div>

      <div className={`${admin.card} overflow-x-auto`}>
        <table className="w-full border-collapse text-[15px]">
          <thead className="border-b border-gray-300 bg-gray-100">
            <tr>
              <th className={admin.th}>Time</th>
              <th className={admin.th}>Guest</th>
              <th className={`${admin.th} hidden md:table-cell`}>Contact</th>
              <th className={`${admin.th} hidden lg:table-cell`}>Notes</th>
              <th className={admin.th}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {error && !bookings ? (
              <tr><td colSpan={5} className="p-6 text-center font-semibold text-red-700">{error}</td></tr>
            ) : !bookings ? (
              <tr><td colSpan={5} className="p-6 text-center font-medium text-gray-800">Loading reservations…</td></tr>
            ) : list.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center font-medium text-gray-800">No reservations for this date.</td></tr>
            ) : (
              list.map((b) => (
                <tr key={b._id} className={b.status === "cancelled" ? "bg-gray-50" : "hover:bg-gray-50"}>
                  <td className={`${admin.td} whitespace-nowrap font-bold`}>{fmtTime(b.time)}</td>
                  <td className={admin.td}>
                    <p className={`font-bold ${b.status === "cancelled" ? "line-through" : ""}`}>
                      {[b.guest.title, b.guest.firstName, b.guest.lastName].filter(Boolean).join(" ")}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-gray-900">
                      {b.partySize} {b.partySize === 1 ? "guest" : "guests"}{b.occasion ? ` · ${b.occasion}` : ""}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-gray-900 md:hidden">{b.guest.phone}</p>
                  </td>
                  <td className={`${admin.td} hidden md:table-cell`}>
                    <p className="font-semibold">{b.guest.phone}</p>
                    <p className="max-w-[240px] truncate text-sm font-medium text-gray-900">{b.guest.email}</p>
                    <p className="mt-0.5 font-mono text-sm text-gray-800">{b.reference}</p>
                  </td>
                  <td className={`${admin.td} hidden max-w-[280px] lg:table-cell`}>
                    {b.specialRequests || b.dietary ? (
                      <p className="text-sm font-medium">{[b.dietary?.join(", "), b.specialRequests].filter(Boolean).join(" · ")}</p>
                    ) : (
                      <span className="text-gray-500">—</span>
                    )}
                  </td>
                  <td className={admin.td}>
                    <select
                      value={b.status}
                      onChange={(e) => updateStatus(b._id, e.target.value)}
                      className={`${admin.input} cursor-pointer font-semibold ${STATUSES.find((s) => s.value === b.status)?.cls ?? ""}`}
                      aria-label={`Status for ${b.guest.firstName} ${b.guest.lastName}`}
                    >
                      {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {error && bookings && <p className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
    </>
  );
}
