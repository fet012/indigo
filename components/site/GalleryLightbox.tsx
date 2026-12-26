"use client";
// Full-screen photo viewer: close (top right), previous/next, arrow keys, Escape,
// swipe on touch screens. Focus is kept inside while open and restored on close.
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { VenuePhoto } from "@/lib/gallery";

type Props = { photos: VenuePhoto[]; open: boolean; onClose: () => void };

const SWIPE_THRESHOLD = 50;

export default function GalleryLightbox({ photos, open, onClose }: Props) {
  const [index, setIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);

  const prev = useCallback(() => setIndex((i) => (i - 1 + photos.length) % photos.length), [photos.length]);
  const next = useCallback(() => setIndex((i) => (i + 1) % photos.length), [photos.length]);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>("button");
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus();
    };
  }, [open, onClose, prev, next]);

  if (!open) return null;
  const current = photos[index];
  // Load only the photo on show and its two neighbours.
  const near = (i: number) => [0, 1, photos.length - 1].includes((i - index + photos.length) % photos.length);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Photos of Indigo"
      className="fixed inset-0 z-[100] flex flex-col bg-[#0B0016] motion-safe:animate-fade-in"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > SWIPE_THRESHOLD) (dx > 0 ? prev : next)();
        touchX.current = null;
      }}
    >
      <div className="flex items-center justify-between px-4 py-4 md:px-8 md:py-6">
        <p className="text-sm font-medium tabular-nums text-white/80" aria-live="polite">
          {index + 1} / {photos.length}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close photos"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>

      <div className="relative flex-1 mx-4 md:mx-24">
        {photos.map((p, i) => near(i) && (
          <Image
            key={p.src}
            src={p.src}
            alt={i === index ? p.alt : ""}
            aria-hidden={i !== index}
            fill
            loading="eager"
            sizes="(max-width: 768px) 100vw, 80vw"
            className={`object-contain transition-[opacity,transform] duration-500 ease-settle motion-reduce:transition-opacity ${i === index ? "opacity-100" : "scale-[1.02] opacity-0"}`}
          />
        ))}
      </div>

      <p className="px-6 py-4 text-center text-sm text-white/75 md:py-6">{current.alt}</p>

      <button
        type="button"
        onClick={prev}
        aria-label="Previous photo"
        className="absolute left-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white transition-colors hover:bg-white/20 md:left-6"
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
      </button>
      <button
        type="button"
        onClick={next}
        aria-label="Next photo"
        className="absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white transition-colors hover:bg-white/20 md:right-6"
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>
  );
}
