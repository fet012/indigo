"use client";
// Dashboard search bar with suggestions as staff type (name, phone, email, Guest ID, reference).
// Matches from reservations already on screen (`loaded`) show at once; the rest follow from
// GET /api/admin/suggest. Arrow keys + Enter pick one; Enter alone searches for the typed text.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { admin } from "@/lib/adminUi";
import type { AdminBooking } from "@/lib/adminBookings";
import { MAX_SUGGESTIONS, MIN_SEARCH, matchesSearch, searchPatterns, type GuestSuggestion } from "@/lib/guestSearch";

const day = (iso: string, today: string) =>
  iso === today
    ? "Today"
    : new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
const STATUS: Record<string, string> = { seated: "Seated", completed: "Completed", no_show: "No show", cancelled: "Cancelled" };

function summary(s: GuestSuggestion, today: string) {
  if (!s.booking) return `Walk-in · ${s.visits} ${s.visits === 1 ? "visit" : "visits"}`;
  const { date, time, partySize, status } = s.booking;
  return [`${day(date, today)}, ${clock(time)}`, `${partySize} ${partySize === 1 ? "guest" : "guests"}`, STATUS[status]].filter(Boolean).join(" · ");
}

export default function GuestSearch({ value, onChange, today, loaded, onPick, onSearch }: {
  value: string;
  onChange: (text: string) => void;
  today: string;
  loaded: AdminBooking[];
  onPick: (guest: GuestSuggestion) => void;
  onSearch: (text: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [remote, setRemote] = useState<{ q: string; list: GuestSuggestion[]; failed?: boolean }>({ q: "", list: [] });
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const q = value.trim();
  const enough = q.length >= MIN_SEARCH;

  useEffect(() => {
    if (!open || !enough) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/admin/suggest?q=${encodeURIComponent(q)}`, { signal: ctrl.signal, cache: "no-store" })
        .then((r) => {
          if (r.status === 401) window.location.href = "/admin/login";
          return r.ok ? r.json() : Promise.reject();
        })
        .then((d) => setRemote({ q, list: d.suggestions }))
        .catch(() => { if (!ctrl.signal.aborted) setRemote({ q, list: [], failed: true }); });
    }, 150);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, open, enough]);

  const local = useMemo(() => {
    if (!open || !enough) return [];
    const p = searchPatterns(q);
    const found = new Map<string, GuestSuggestion>();
    for (const b of loaded) {
      const g = b.guest;
      if (!g._id || found.has(g._id) || !matchesSearch(p, { ...g, reference: b.reference })) continue;
      found.set(g._id, {
        guestId: g._id, name: `${g.firstName} ${g.lastName}`.trim(), phone: g.phone, email: g.email, visits: 0,
        booking: { date: b.date, time: b.time, partySize: b.partySize, status: b.status, reference: b.reference },
      });
    }
    return Array.from(found.values());
  }, [q, open, enough, loaded]);

  const waiting = remote.q !== q;
  // Instant matches keep their place in the list; the server's version of them knows the next reservation.
  const fromServer = waiting ? [] : remote.list;
  const items = [
    ...local.map((l) => fromServer.find((r) => r.guestId === l.guestId) ?? l),
    ...fromServer.filter((r) => !local.some((l) => l.guestId === r.guestId)),
  ].slice(0, MAX_SUGGESTIONS);
  const show = open && enough;

  function pick(s: GuestSuggestion) {
    setOpen(false);
    setActive(-1);
    onPick(s);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!enough) return;
      e.preventDefault();
      setOpen(true);
      if (items.length) {
        const next = e.key === "ArrowDown" ? (active + 1) % items.length : (active <= 0 ? items.length : active) - 1;
        setActive(next);
        document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest" }); // the list can be taller than a small screen
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (show && items[active]) return pick(items[active]);
      if (enough) { setOpen(false); onSearch(q); }
    } else if (e.key === "Escape" && show) {
      e.preventDefault(); // close the list first; a second Escape clears the text
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <div className="relative mb-6" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <svg className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z" />
      </svg>
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-expanded={show}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={show && items[active] ? `${id}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Search by name, phone, email or reference"
        aria-label="Search guests by name, phone, email or reference"
        className={`${admin.input} w-full text-ellipsis pl-12`}
      />
      {show && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-desk-field bg-white shadow-soft">
          <ul id={`${id}-list`} role="listbox" aria-label="Matching guests" className="max-h-[60vh] overflow-y-auto">
            {items.map((s, i) => (
              <li
                key={s.guestId}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()} // keep focus, so the list is still open for the click
                onClick={() => pick(s)}
                onMouseMove={() => setActive(i)} // not onMouseEnter: a resting mouse must not choose what Enter opens
                className={`flex cursor-pointer flex-col gap-x-4 border-b border-desk-line px-4 py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between ${i === active ? "bg-desk-tint" : ""}`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-base font-bold text-gray-950">{s.name}</span>
                  <span className="block truncate text-sm font-semibold text-gray-950">{s.phone} · {s.email}</span>
                </span>
                <span className="shrink-0 text-sm font-medium text-muted">{summary(s, today)}</span>
              </li>
            ))}
          </ul>
          {!items.length && (
            <p role="status" className="px-4 py-3 text-sm font-semibold text-gray-900">
              {waiting ? "Searching…" : remote.failed ? "Search isn't working right now. Check your connection." : `No guest matches “${q}”.`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
