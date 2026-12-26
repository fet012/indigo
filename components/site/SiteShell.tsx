"use client";
// Page frame for guest-facing pages: rotating venue photography, the Indigo wordmark,
// the "View Photos" button and the full-screen gallery.
import { useCallback, useState } from "react";
import Link from "next/link";
import BackgroundSlideshow from "@/components/site/BackgroundSlideshow";
import GalleryLightbox from "@/components/site/GalleryLightbox";
import { BACKGROUND_PHOTOS, GALLERY_PHOTOS } from "@/lib/gallery";

/** The page wrapper a Sheet makes inert while it's open. */
export const SITE_PAGE_ID = "site-page";

export default function SiteShell({ children }: { children: React.ReactNode }) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const closeGallery = useCallback(() => setGalleryOpen(false), []);

  return (
    <div id={SITE_PAGE_ID} className="relative isolate flex min-h-dvh flex-col bg-night">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-ink">
        Skip to main content
      </a>

      <BackgroundSlideshow photos={BACKGROUND_PHOTOS} paused={galleryOpen} />

      <header className="flex items-center justify-between gap-3 px-4 min-[360px]:px-5 pb-2 pt-5 md:px-10 md:pt-8">
        <Link href="/reservations" className="flex items-baseline gap-2 whitespace-nowrap rounded-md text-white" aria-label="Indigo by Fortys, reservations">
          <span className="font-display text-[1.75rem] font-semibold leading-none md:text-[2rem]">Indigo</span>
          <span className="text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-lavender-300 min-[360px]:tracking-[0.2em]">by Fortys</span>
        </Link>
        <button
          type="button"
          onClick={() => setGalleryOpen(true)}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/30 bg-night/60 px-3.5 min-[360px]:px-4 text-sm font-medium text-white transition-colors hover:border-brass-300 hover:bg-night md:px-5 md:text-base"
        >
          <svg className="hidden h-4 w-4 min-[360px]:block" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24" aria-hidden>
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="9" cy="10" r="2" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 16l-5-5-9 9" />
          </svg>
          View Photos
        </button>
      </header>

      <main id="main" className="flex flex-1 flex-col items-center px-4 pb-20 pt-4 md:pt-8">
        {children}
      </main>

      <GalleryLightbox photos={GALLERY_PHOTOS} open={galleryOpen} onClose={closeGallery} />
    </div>
  );
}
