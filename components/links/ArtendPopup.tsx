"use client";
// components/links/ArtendPopup.tsx — "Pourtrait" event announcement (first called ARTEND, hence the names in code), rendered only by app/page.tsx ("/").
// Shown once per day per device (the phone's local date, in localStorage). If storage is blocked
// it still opens and closes normally; it just can't remember. Modal: focus moves in and is trapped,
// the page behind is inert and doesn't scroll, and focus returns where it was on close.
// Text and the on/off switch: venueConfig.artend.
import { useCallback, useEffect, useRef, useState } from "react";
import { CloseIcon } from "@/components/links/icons";

const SEEN_KEY = "indigo_artend_seen";
const FADE_MS = 200;
// Lets the cover sign light up first; the pop-up then arrives over a page that's been seen.
const OPEN_DELAY_MS = 900;
// Arch-topped poster, like the bar's lit niches. Horizontal radius 50%; the fixed vertical radius
// keeps the curve close to a semicircle at the card's widths (288–352px).
const ARCH_RADIUS = "50% 50% 18px 18px / 168px 168px 18px 18px";
const TRIM_RADIUS = "50% 50% 12px 12px / 158px 158px 12px 12px";

function localDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function seenToday() {
  try {
    return localStorage.getItem(SEEN_KEY) === localDate();
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, localDate());
  } catch {
    /* storage blocked: it'll show again next visit */
  }
}

type Props = {
  label: string;
  title: string;
  body: string;
  cta: string;
  /** id of the page wrapper made inert while the pop-up is open */
  pageId: string;
  /** elements to focus on close when nothing on the page had focus before: the first visible one (phone or desktop h1) */
  fallbackFocusIds: string[];
};

export default function ArtendPopup({ label, title, body, cta, pageId, fallbackFocusIds }: Props) {
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const closing = useRef(false);

  // Decide after mount (localStorage is client-only), so it never flashes during server render.
  useEffect(() => {
    if (seenToday()) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer = 0;
    const show = () => {
      // The guest is already in a sheet or the gallery: wait rather than cover it.
      if (document.querySelector('[aria-modal="true"]')) {
        timer = window.setTimeout(show, 1000);
        return;
      }
      const active = document.activeElement;
      returnTo.current = active instanceof HTMLElement && active !== document.body ? active : null;
      setOpen(true);
    };
    timer = window.setTimeout(show, reduce ? 0 : OPEN_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    setVisible(false);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      setOpen(false);
      // After React has removed the dialog and the page is no longer inert.
      requestAnimationFrame(() => {
        const target =
          returnTo.current && returnTo.current.isConnected ? returnTo.current
            : fallbackFocusIds.map((id) => document.getElementById(id)).find((el) => el && el.getClientRects().length > 0);
        target?.focus({ preventScroll: true });
      });
    }, reduce ? 0 : FADE_MS);
  }, [fallbackFocusIds]);

  useEffect(() => {
    if (!open) return;
    markSeen();

    const page = document.getElementById(pageId);
    page?.setAttribute("inert", "");
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";

    ctaRef.current?.focus({ preventScroll: true });
    const frame = requestAnimationFrame(() => setVisible(true));

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button, [href]"));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = dialogRef.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      page?.removeAttribute("inert");
      html.style.overflow = prevOverflow;
    };
  }, [open, pageId, close]);

  if (!open) return null;

  return (
    <div
      className={
        "fixed inset-0 z-50 flex items-center justify-center bg-[rgba(8,0,16,0.82)] p-4 " /* plain dark overlay */ +
        "transition-opacity duration-200 ease-out motion-reduce:transition-none " +
        "[&_*:focus-visible]:ring-brass-300 [&_*:focus-visible]:ring-offset-night " +
        (visible ? "opacity-100" : "opacity-0")
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="artend-title"
        aria-describedby="artend-body"
        className={
          "relative w-full max-w-[22rem] transition-transform motion-reduce:transition-none " +
          (visible ? "duration-[560ms] ease-settle" : "translate-y-5 duration-200 ease-in motion-reduce:translate-y-0")
        }
      >
        <div
          className="relative max-h-[calc(100dvh-2rem)] overflow-y-auto bg-night-raised text-center text-plaster"
          style={{ borderRadius: ARCH_RADIUS }}
        >
          {/* Solid indigo, a step lighter than the page. The niche's arched trim: */}
          <div aria-hidden className="pointer-events-none absolute inset-[9px] border border-brass-300/40" style={{ borderRadius: TRIM_RADIUS }} />

          <div className="relative px-7 pb-7 pt-[4.75rem] [@media(max-height:600px)]:pt-16">
            <p className="font-display text-[1.125rem] italic leading-snug text-brass-300">{label}</p>

            <div className="relative mx-auto mt-2 w-fit">
              <Brushstroke />
              <h2
                id="artend-title"
                className="relative whitespace-nowrap font-display text-[3.5rem] font-semibold leading-none tracking-[0.02em] text-plaster [@media(max-height:600px)]:text-[2.9rem] min-[360px]:text-[4.125rem]"
              >
                {title}
              </h2>
            </div>

            <p id="artend-body" className="mx-auto mt-7 max-w-[17rem] text-[0.9375rem] leading-relaxed text-plaster/85">
              {body}
            </p>

            <button
              ref={ctaRef}
              type="button"
              onClick={close}
              className="mt-7 inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-brass-500 px-6 text-[0.9375rem] font-semibold text-night transition-[background-color,transform] duration-150 hover:bg-brass-300 active:scale-[0.98]"
            >
              {cta}
            </button>
          </div>
        </div>

        {/* Outside the arch's clip, over its cut-away shoulder: always visible, never covers text. */}
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute -right-1 -top-1 inline-flex h-11 w-11 items-center justify-center rounded-full border border-plaster/30 bg-night text-plaster transition-colors hover:border-brass-300"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

// One dry amber brushstroke under the headline, as if painted on the wall, with a fleck at its tail.
// The filter roughens its edges and breaks it into bristle streaks.
function Brushstroke() {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 300 70"
      preserveAspectRatio="none"
      className="pointer-events-none absolute -left-[5%] top-[60%] h-[0.7em] w-[110%] text-[3.75rem] motion-safe:animate-paint-on motion-safe:[animation-delay:420ms]"
    >
      <defs>
        <linearGradient id="artend-paint" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#C98A45" />
          <stop offset="0.55" stopColor="#D39A55" />
          <stop offset="1" stopColor="#E8BF84" />
        </linearGradient>
        <filter id="artend-dry" x="-5%" y="-40%" width="110%" height="180%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03 0.55" numOctaves="2" seed="7" result="edge" />
          <feDisplacementMap in="SourceGraphic" in2="edge" scale="9" xChannelSelector="R" yChannelSelector="G" result="rough" />
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.42" numOctaves="1" seed="3" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2" result="bristles" />
          <feComposite in="rough" in2="bristles" operator="in" />
        </filter>
      </defs>
      <g filter="url(#artend-dry)" fill="url(#artend-paint)">
        <path d="M6 40C38 27 96 22 152 25s103 7 138-6c4 4 5 11 2 15-35 16-90 20-142 19S52 52 12 56C4 54 2 45 6 40Z" opacity="0.92" />
        <circle cx="291" cy="52" r="3.2" />
        <circle cx="282" cy="60" r="1.6" />
      </g>
    </svg>
  );
}
