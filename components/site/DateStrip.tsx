"use client";
// Day picker for the booking page: every bookable day in one swipeable row (arrows on wider
// screens). Days are native radios, so arrow keys and screen readers work; closed days are disabled.
import { useEffect, useMemo, useRef, useState } from "react";
import { choiceCls, labelCls } from "@/lib/ui";

type Props = { days: string[]; value: string; onChange: (iso: string) => void; isClosed: (iso: string) => boolean };

const part = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });

export default function DateStrip({ days, value, onChange, isClosed }: Props) {
  const row = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const items = useMemo(
    () => days.map((iso) => ({
      iso,
      closed: isClosed(iso),
      weekday: part(iso, { weekday: "short" }),
      day: part(iso, { day: "numeric" }),
      month: part(iso, { month: "short" }),
      full: part(iso, { weekday: "long", day: "numeric", month: "long" }),
    })),
    [days, isClosed]
  );

  const measure = () => {
    const el = row.current;
    if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  useEffect(measure, [items]);

  // Coming back to this step (or picking a half-hidden day): keep the chosen day in view.
  // Scrolls only this row, never the page.
  useEffect(() => {
    const el = row.current;
    const chosen = el?.querySelector<HTMLElement>("input:checked")?.parentElement;
    if (!el || !chosen) return;
    const left = chosen.offsetLeft - 24;
    const right = chosen.offsetLeft + chosen.offsetWidth + 24;
    if (left < el.scrollLeft) el.scrollLeft = left;
    else if (right > el.scrollLeft + el.clientWidth) el.scrollLeft = right - el.clientWidth;
  }, [value, items]);

  const page = (dir: 1 | -1) => {
    const el = row.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  // Fade only the side that has more days to show.
  const mask = `linear-gradient(to right, ${edge.start ? "#000" : "transparent"}, #000 36px, #000 calc(100% - 36px), ${edge.end ? "#000" : "transparent"})`;

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Date</legend>
      <div className="flex min-h-[44px] items-center justify-between gap-4">
        <span className={`${labelCls} !mb-0`} aria-hidden>Date</span>
        <div className="hidden gap-2 sm:flex">
          <PageButton label="Earlier dates" path="M15 19l-7-7 7-7" disabled={edge.start} onClick={() => page(-1)} />
          <PageButton label="Later dates" path="M9 5l7 7-7 7" disabled={edge.end} onClick={() => page(1)} />
        </div>
      </div>
      {/* Vertical padding leaves room for the focus ring inside the scroll area. */}
      <div
        ref={row}
        onScroll={measure}
        style={{ maskImage: mask, WebkitMaskImage: mask }}
        className="scrollbar-none relative -mx-1 flex min-h-[92px] gap-2 overflow-x-auto px-1 py-1"
      >
        {items.map((d) => (
          <label key={d.iso} className="relative w-[62px] shrink-0">
            <input
              type="radio"
              name="date"
              value={d.iso}
              checked={value === d.iso}
              disabled={d.closed}
              onChange={() => onChange(d.iso)}
              className="peer sr-only"
              aria-label={d.closed ? `${d.full}, closed` : d.full}
            />
            <span className={`${choiceCls} h-[84px] flex-col gap-0.5`} aria-hidden>
              <span className="text-xs font-medium">{d.weekday}</span>
              <span className={`text-xl font-semibold leading-tight ${d.closed ? "line-through decoration-1" : ""}`}>{d.day}</span>
              <span className="text-xs font-medium">{d.closed ? "Closed" : d.month}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function PageButton({ label, path, disabled, onClick }: { label: string; path: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-edge bg-white text-indigo-900 transition-[border-color,opacity] duration-150 hover:border-indigo-500 disabled:pointer-events-none disabled:opacity-40"
    >
      <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d={path} />
      </svg>
    </button>
  );
}
