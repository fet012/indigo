"use client";
// components/links/PhotosButton.tsx — "View Photos" at the top of the links page ("/"). Same button
// and full-screen gallery as SiteShell on /reservations, with a solid fill to match the links page.
import { useCallback, useState } from "react";
import GalleryLightbox from "@/components/site/GalleryLightbox";
import { GALLERY_PHOTOS } from "@/lib/gallery";

export default function PhotosButton() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-plaster/25 bg-night-raised px-4 text-sm font-medium text-plaster transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] hover:border-brass-300 hover:bg-night-lift md:px-5 md:text-base"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24" aria-hidden>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="9" cy="10" r="2" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 16l-5-5-9 9" />
        </svg>
        View Photos
      </button>
      <GalleryLightbox photos={GALLERY_PHOTOS} open={open} onClose={close} />
    </>
  );
}
