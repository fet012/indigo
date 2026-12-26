// app/not-found.tsx — 404 for the whole site, including expired or mistyped /manage links.
import type { Metadata } from "next";
import Link from "next/link";
import { ICON_PATTERN, ICON_PATTERN_SIZE } from "@/components/links/pattern";

export const metadata: Metadata = { title: "Page not found | Indigo by Fortys", robots: { index: false, follow: false } };

const button = "flex min-h-[56px] w-full items-center justify-center rounded-2xl px-5 text-[0.9375rem] transition-[background-color,border-color,transform] duration-150 active:scale-[0.985]";

export default function NotFound() {
  return (
    <div
      className="flex min-h-dvh flex-col bg-night text-plaster [&_*:focus-visible]:ring-brass-300 [&_*:focus-visible]:ring-offset-night"
      style={{ backgroundImage: ICON_PATTERN, backgroundSize: ICON_PATTERN_SIZE, backgroundRepeat: "repeat" }}
    >
      <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col items-center justify-center px-4 py-12 text-center motion-safe:animate-fade-up">
        {/* An empty niche. */}
        <svg viewBox="0 0 64 76" className="h-28 w-24 text-brass-300" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" aria-hidden>
          <path d="M4 72V32a28 28 0 0 1 56 0v40Z" className="fill-night-raised" />
          <path d="M10 50h44" strokeOpacity="0.5" />
        </svg>
        <h1 className="text-balance mt-8 font-display text-[2.75rem] font-semibold leading-[1.1]">We can&apos;t find that page</h1>
        <p className="text-balance mt-3 text-[0.9375rem] leading-relaxed text-vein">The link may be old or mistyped.</p>
        <Link href="/" className={`${button} mt-8 bg-brass-500 font-semibold text-night hover:bg-brass-300`}>Back to Indigo</Link>
        <Link href="/reservations" className={`${button} mt-3 border border-plaster/[0.16] bg-night-raised font-medium hover:border-brass-300/60 hover:bg-night-lift`}>
          Reserve a table
        </Link>
      </main>
    </div>
  );
}
