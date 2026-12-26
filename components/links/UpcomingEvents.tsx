"use client";
// components/links/UpcomingEvents.tsx — "Upcoming events" on the links page (both versions).
// Reads /events/events.json in the browser, never cached. /events is a static folder in
// public_html served by Apache (like /menu): never add an /events route or public/events here.
// Format: [{ "title": "", "date": "YYYY-MM-DD", "image": "/events/flyer.jpg", "link": "" }]
// date and link are optional; events whose date has passed (Lagos time) are hidden.
/* eslint-disable @next/next/no-img-element -- flyers are served by Apache, outside the app's images */
import { useEffect, useState } from "react";
import Sheet from "@/components/links/Sheet";

type EventItem = { title: string; date?: string; image: string; link?: string };
type State = { status: "loading" } | { status: "empty" } | { status: "ready"; events: EventItem[] };

const EVENTS_URL = "/events/events.json";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isSafeUrl = (u: string) => (u.startsWith("/") && !u.startsWith("//")) || /^https:\/\//i.test(u);

/** Today in Lagos as YYYY-MM-DD. */
const lagosToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(
    new Date(`${iso}T12:00:00Z`)
  );

/** Keeps only well-formed, upcoming events, soonest first (undated ones last). */
function parseEvents(raw: unknown): EventItem[] {
  if (!Array.isArray(raw)) return [];
  const today = lagosToday();
  const items: EventItem[] = [];
  for (const e of raw) {
    if (!e || typeof e !== "object") continue;
    const { title, date, image, link } = e as Record<string, unknown>;
    if (typeof image !== "string" || !image.trim() || !isSafeUrl(image.trim())) continue;
    const d = typeof date === "string" && DATE_RE.test(date.trim()) ? date.trim() : undefined;
    if (d && d < today) continue; // already happened
    items.push({
      title: typeof title === "string" ? title.trim().slice(0, 120) : "",
      date: d,
      image: image.trim(),
      link: typeof link === "string" && link.trim() && isSafeUrl(link.trim()) ? link.trim() : undefined,
    });
  }
  return items.sort((a, b) => (a.date ?? "9999-99-99").localeCompare(b.date ?? "9999-99-99"));
}

export default function UpcomingEvents({ pageId }: { pageId: string }) {
  const [state, setState] = useState<State>({ status: "loading" });
  // `active` is kept while the sheet closes, so the flyer doesn't vanish before the sheet does.
  const [active, setActive] = useState<EventItem | null>(null);
  const [viewing, setViewing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`${EVENTS_URL}?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled) return;
        const events = parseEvents(json);
        setState(events.length ? { status: "ready", events } : { status: "empty" });
      })
      .catch(() => !cancelled && setState({ status: "empty" }));
    return () => { cancelled = true; };
  }, []);

  return (
    <section aria-labelledby="events-title" className="mt-10">
      <h2 id="events-title" className="font-display text-[1.75rem] font-semibold leading-tight text-plaster">Upcoming events</h2>

      {state.status === "loading" && (
        <p className="mt-3 text-sm text-vein" role="status">Loading events…</p>
      )}
      {state.status === "empty" && (
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-vein">Nothing on the calendar yet. Check back soon.</p>
      )}
      {state.status === "ready" && (
        <ul
          className="-mx-4 mt-4 flex scrollbar-none snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 motion-safe:animate-fade-in"
          aria-label="Event flyers, swipe for more"
        >
          {state.events.map((ev, i) => (
            <li key={`${ev.image}-${i}`} className={`shrink-0 snap-start ${state.events.length === 1 ? "w-full" : "w-[72%] sm:w-[62%]"}`}>
              <button
                type="button"
                onClick={() => { setActive(ev); setViewing(true); }}
                className="group block w-full rounded-2xl text-left"
                aria-label={`Open flyer${ev.title ? `: ${ev.title}` : ""}${ev.date ? `, ${formatDate(ev.date)}` : ""}`}
              >
                <span className="block aspect-[4/5] overflow-hidden rounded-2xl border border-plaster/[0.16] bg-night-raised">
                  <img src={ev.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 ease-settle motion-safe:group-hover:scale-[1.03]" />
                </span>
                {(ev.title || ev.date) && (
                  <span className="mt-2 block px-1">
                    {ev.title && <span className="block text-[0.9375rem] font-medium leading-snug text-plaster">{ev.title}</span>}
                    {ev.date && <span className="mt-0.5 block text-sm text-vein">{formatDate(ev.date)}</span>}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <Sheet
        open={viewing}
        onClose={() => setViewing(false)}
        labelledBy="event-viewer-title"
        pageId={pageId}
        panelClassName="bg-night-raised text-plaster sm:max-w-lg"
        closeClassName="bg-night/80 text-plaster hover:bg-night"
      >
        {active && (
          <div className="p-4 pb-6">
            <img src={active.image} alt={active.title ? `Flyer: ${active.title}` : "Event flyer"}
              className="mx-auto max-h-[70dvh] w-auto max-w-full rounded-xl object-contain" />
            <h3 id="event-viewer-title" className="mt-4 px-1 font-display text-[1.5rem] font-semibold leading-tight">
              {active.title || "Upcoming event"}
            </h3>
            {active.date && <p className="mt-1 px-1 text-[0.9375rem] text-vein">{formatDate(active.date)}</p>}
            {active.link && (
              <a href={active.link} target={active.link.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer"
                className="mt-5 flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-brass-500 px-5 text-[0.9375rem] font-semibold text-night transition-colors hover:bg-brass-300">
                More details
              </a>
            )}
          </div>
        )}
      </Sheet>
    </section>
  );
}
