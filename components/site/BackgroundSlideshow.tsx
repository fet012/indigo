"use client";
// Full-bleed venue photos that crossfade every few seconds behind the page.
// Stops for prefers-reduced-motion, when the tab is hidden, when `paused` is set
// (e.g. gallery open), and has a visible pause control (WCAG 2.2.2).
import { useEffect, useState } from "react";
import Image from "next/image";
import type { VenuePhoto } from "@/lib/gallery";

type Props = { photos: VenuePhoto[]; intervalMs?: number; paused?: boolean };

export default function BackgroundSlideshow({ photos, intervalMs = 3000, paused = false }: Props) {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hidden, setHidden] = useState(false);
  // Photos are large: load the first, then each next one just before it's needed.
  const [loaded, setLoaded] = useState(1);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    const onVis = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      mq.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const running = !paused && !userPaused && !reducedMotion && !hidden && photos.length > 1;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % photos.length), intervalMs);
    return () => clearInterval(t);
  }, [running, intervalMs, photos.length]);

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setLoaded((n) => Math.max(n, Math.min(photos.length, index + 2))), 500);
    return () => clearTimeout(t);
  }, [running, index, photos.length]);

  return (
    <>
      <div className="fixed inset-0 -z-10 overflow-hidden bg-night" aria-hidden>
        {photos.slice(0, loaded).map((p, i) => (
          <Image
            key={p.src}
            src={p.src}
            alt=""
            fill
            sizes="100vw"
            quality={70}
            priority={i === 0}
            className={`object-cover transition-opacity duration-[1600ms] ease-in-out motion-safe:animate-drift ${i === index ? "opacity-100" : "opacity-0"}`}
            // Every photo drifts in and back out slowly; pausing the slideshow also stops the drift.
            style={{ animationIterationCount: "infinite", animationDirection: "alternate", animationPlayState: running && i === index ? "running" : "paused" }}
          />
        ))}
        {/* Scrim: keeps header text and the step indicator legible on any photo */}
        <div className="absolute inset-0 bg-gradient-to-b from-night/90 via-night/55 to-night/85" />
      </div>

      {!reducedMotion && photos.length > 1 && (
        <button
          type="button"
          onClick={() => setUserPaused((p) => !p)}
          aria-label={userPaused ? "Play background photos" : "Pause background photos"}
          // absolute (not fixed): sits in SiteShell's bottom padding at the end of the page,
          // so it never floats over the form or its Continue button while scrolling.
          className="absolute bottom-4 left-4 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-night/70 text-white/90 transition-colors hover:bg-night"
        >
          {userPaused ? (
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5.14v13.72a1 1 0 001.52.85l10.6-6.86a1 1 0 000-1.7L9.52 4.29A1 1 0 008 5.14z" /></svg>
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
          )}
        </button>
      )}
    </>
  );
}
