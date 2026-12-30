"use client";
// Staff "New reservation" (e.g. a large party that phoned in). Saved like any booking,
// but the server skips the daily guest limit and online rules (party size, opening hours).
import { useEffect, useRef, useState } from "react";
import Dialog, { DialogHeader } from "@/components/admin/Dialog";
import Notice from "@/components/admin/Notice";
import { admin } from "@/lib/adminUi";
import { venueConfig } from "@/lib/venue.config";

type Form = {
  date: string;
  time: string;
  partySize: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  occasion: string;
  specialRequests: string;
  sendConfirmation: boolean;
};

const label = admin.label;

export default function NewReservationDialog({
  defaultDate,
  onClose,
  onCreated,
}: {
  defaultDate: string;
  onClose: () => void;
  onCreated: (date: string, reference: string) => void;
}) {
  const [f, setF] = useState<Form>({
    date: defaultDate, time: "", partySize: "", firstName: "", lastName: "", phone: "", email: "",
    occasion: "", specialRequests: "", sendConfirmation: true,
  });
  const [booked, setBooked] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<React.ReactNode>("");
  const firstField = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    firstField.current?.focus(); // runs after Dialog has opened, which would focus Close
  }, []);

  // Show how full the chosen day is (informational only: staff may go over the limit).
  useEffect(() => {
    if (!f.date) return;
    let cancelled = false;
    setBooked(null);
    fetch(`/api/availability?date=${f.date}&party=1`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !cancelled && d && setBooked(venueConfig.booking.dailyCapacity - d.remaining))
      .catch(() => {});
    return () => { cancelled = true; };
  }, [f.date]);

  const capacity = venueConfig.booking.dailyCapacity;
  const party = Number(f.partySize) || 0;
  const overLimit = booked !== null && booked + party > capacity;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: f.date,
          time: f.time,
          partySize: party,
          sendConfirmation: f.sendConfirmation,
          guest: {
            firstName: f.firstName, lastName: f.lastName, phone: f.phone, email: f.email,
            occasion: f.occasion, specialRequests: f.specialRequests,
          },
        }),
      });
      if (res.status === 401) {
        // Stay here instead of opening the sign-in page: that would lose everything typed.
        setError(<>Your login has expired. <a href="/admin/login" target="_blank" className="underline underline-offset-4">Sign in in a new tab</a>, then come back and save again.</>);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.message || "Couldn't save the reservation."); return; }
      onCreated(data.date, data.reference);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog labelledBy="new-res-title" onClose={onClose}>
      <form onSubmit={submit}>
        <DialogHeader id="new-res-title" title="New reservation" onClose={onClose} />

        <h3 className="mt-5 text-sm font-medium text-muted">Booking</h3>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="col-span-2 sm:col-span-1">
            <label htmlFor="nr-date" className={label}>Date</label>
            <input ref={firstField} id="nr-date" type="date" required value={f.date} onChange={(e) => set("date", e.target.value)} className={`${admin.input} mt-1 w-full`} />
          </div>
          <div>
            <label htmlFor="nr-time" className={label}>Time</label>
            <input id="nr-time" type="time" required step={1800} value={f.time} onChange={(e) => set("time", e.target.value)} className={`${admin.input} mt-1 w-full`} />
          </div>
          <div>
            <label htmlFor="nr-party" className={label}>Guests</label>
            <input id="nr-party" type="number" required min={1} max={500} value={f.partySize} onChange={(e) => set("partySize", e.target.value)} className={`${admin.input} mt-1 w-full`} />
          </div>
        </div>

        <p className={`mt-3 text-sm ${overLimit ? "font-semibold text-amber-900" : "font-medium text-muted"}`}>
          {booked === null
            ? "Checking how full this date is…"
            : overLimit
              ? `${booked} of ${capacity} guests already booked. This takes the day over the ${capacity}-guest online limit (allowed for staff bookings).`
              : `${booked} of ${capacity} guests already booked for this date.`}
        </p>

        <h3 className="mt-6 border-t border-desk-line pt-5 text-sm font-medium text-muted">Guest</h3>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="nr-first" className={label}>First name</label>
            <input id="nr-first" required value={f.firstName} onChange={(e) => set("firstName", e.target.value)} className={`${admin.input} mt-1 w-full`} />
          </div>
          <div>
            <label htmlFor="nr-last" className={label}>Last name</label>
            <input id="nr-last" required value={f.lastName} onChange={(e) => set("lastName", e.target.value)} className={`${admin.input} mt-1 w-full`} />
          </div>
          <div>
            <label htmlFor="nr-phone" className={label}>Phone</label>
            <input id="nr-phone" type="tel" required placeholder="0803 123 4567" value={f.phone} onChange={(e) => set("phone", e.target.value)} className={`${admin.input} mt-1 w-full`} />
          </div>
          <div>
            <label htmlFor="nr-email" className={label}>Email</label>
            <input id="nr-email" type="email" required value={f.email} onChange={(e) => set("email", e.target.value)} className={`${admin.input} mt-1 w-full`} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="nr-occasion" className={label}>Occasion (optional)</label>
            <input id="nr-occasion" maxLength={60} value={f.occasion} onChange={(e) => set("occasion", e.target.value)} className={`${admin.input} mt-1 w-full`} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="nr-notes" className={label}>Notes / special requests (optional)</label>
            <textarea id="nr-notes" rows={3} maxLength={500} value={f.specialRequests} onChange={(e) => set("specialRequests", e.target.value)} className={`${admin.textarea} mt-1 w-full`} />
          </div>
        </div>

        <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-semibold text-gray-950">
          <input type="checkbox" checked={f.sendConfirmation} onChange={(e) => set("sendConfirmation", e.target.checked)} className="h-5 w-5 shrink-0 accent-indigo-500" />
          Email the guest a confirmation
        </label>

        {error && <Notice tone="bad" role="alert" className="mt-4">{error}</Notice>}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className={admin.btnOutline}>Cancel</button>
          <button type="submit" disabled={saving} className={admin.btn}>{saving ? "Saving…" : "Save reservation"}</button>
        </div>
      </form>
    </Dialog>
  );
}
