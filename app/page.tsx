// app/page.tsx — links page at "/": cover, profile, and the venue's main links.
// Button order (keep it):
//   Normal (/):        View menu, Connect to Wi-Fi (disabled, "Available at Indigo"), Reserve a table,
//                      Leave a review, Merch (disabled, "Coming soon"), then the "Visiting us?…" line.
//   QR (/?from=qr):    Get your free appetizer / Welcome back, check in, View menu, Connect to Wi-Fi,
//                      Reserve a table, Leave a review, Merch (disabled, "Coming soon").
//   Both, after that:  Upcoming events, social icons, Privacy.
// The rewards button (walk-in check-in) only appears for ?from=qr, i.e. the QR code at the entrance.
// The menu (/menu/) is a static folder served by Apache, outside this app: plain <a>, never a route.
// Links and the ARTEND pop-up text live in lib/venue.config.ts.
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { venueConfig } from "@/lib/venue.config";
import RewardsLink from "@/components/links/RewardsLink";
import PhotosButton from "@/components/links/PhotosButton";
import WifiConnect from "@/components/links/WifiConnect";
import UpcomingEvents from "@/components/links/UpcomingEvents";
import ArtendPopup from "@/components/links/ArtendPopup";
import { BagIcon, CalendarIcon, InstagramIcon, MenuIcon, QrIcon, StarIcon, TikTokIcon, WifiIcon, XIcon } from "@/components/links/icons";
import { ICON_PATTERN, ICON_PATTERN_SIZE } from "@/components/links/pattern";

const TITLE = "Indigo by Fortys | Rooftop bar in Surulere, Lagos";
const DESCRIPTION =
  "Rooftop cocktails, dinner and city views in Surulere, Lagos. See the menu, reserve a table and follow Indigo by Fortys.";
const SHARE_IMAGE = { url: "/images/og-share.jpg", width: 1200, height: 630, alt: "The illuminated Indigo by Fortys sign above the bar" };

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Indigo by Fortys",
    locale: "en_NG",
    url: "/",
    title: TITLE,
    description: DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [SHARE_IMAGE.url] },
};

const PAGE_ID = "links-page";
const TITLE_ID = "links-title";

// Every quiet link shares one shape; the rewards link is the one brass button. All fills are solid,
// so the background pattern never shows through a button.
const rowBase =
  "flex min-h-[58px] w-full items-center gap-4 rounded-2xl px-5 text-[0.9375rem] font-medium leading-snug";
const quietRow =
  `${rowBase} border border-plaster/[0.16] bg-night-raised text-plaster transition-colors duration-150 ` +
  "hover:border-brass-300/60 hover:bg-night-lift [&>svg]:shrink-0 [&>svg]:text-brass-300";
const primaryRow =
  `${rowBase} bg-brass-500 font-semibold text-night ` +
  "transition-colors duration-150 hover:bg-brass-300 [&>svg]:shrink-0";

export default function LinksPage({ searchParams }: { searchParams: { [key: string]: string | string[] | undefined } }) {
  const fromQr = searchParams.from === "qr";
  const { links, artend } = venueConfig;
  // Same style for every icon; any link left empty in venue.config is hidden.
  const socials = [
    { href: links.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: links.tiktok, label: "TikTok", Icon: TikTokIcon },
    { href: links.x, label: "X", Icon: XIcon },
  ].filter((s) => s.href.trim() !== "");

  return (
    <>
      <div
        id={PAGE_ID}
        className="relative isolate flex min-h-dvh flex-col bg-night text-plaster [&_*:focus-visible]:ring-brass-300 [&_*:focus-visible]:ring-offset-night"
        style={{ backgroundImage: ICON_PATTERN, backgroundSize: ICON_PATTERN_SIZE, backgroundRepeat: "repeat" }}
      >

        {/* Top bar, placed like the header button on /reservations (SiteShell). */}
        <div className="flex justify-end px-5 pb-1 pt-5 md:px-10 md:pt-8">
          <PhotosButton />
        </div>

        <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col px-4 pb-8 pt-3 motion-safe:animate-fade-up sm:pt-6">
          {/* Cover, cut as an arch like the lit niches behind the bar. */}
          <div className="relative">
            <div className="relative aspect-square overflow-hidden" style={{ borderRadius: "50% 50% 18px 18px / 50% 50% 18px 18px" }}>
              <Image
                src="/links/cover.jpg"
                alt="The lit Indigo by Fortys sign on the plaster wall behind the bar"
                width={810}
                height={810}
                priority
                sizes="(min-width: 440px) 408px, calc(100vw - 32px)"
                className="h-full w-full object-cover"
              />
              <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-night/85 to-transparent" />
              <div aria-hidden className="pointer-events-none absolute inset-[7px] border border-brass-300/35"
                style={{ borderRadius: "50% 50% 12px 12px / 50% 50% 12px 12px" }} />
            </div>

            <div className="absolute bottom-0 left-1/2 h-[104px] w-[104px] -translate-x-1/2 translate-y-1/2 overflow-hidden rounded-full border-4 border-night bg-white ring-1 ring-brass-300/60">
              <Image src="/links/logo.jpg" alt="Indigo by Fortys logo" width={320} height={320} className="h-full w-full object-cover" />
            </div>
          </div>

          <header className="mt-[68px] text-center">
            <h1 id={TITLE_ID} tabIndex={-1} className="font-display text-[2.5rem] font-semibold leading-tight text-plaster outline-none focus-visible:ring-0 focus-visible:ring-offset-0">
              {venueConfig.name}
            </h1>
            <p className="text-balance mx-auto mt-1 max-w-[20rem] text-[0.9375rem] leading-relaxed text-vein">
              Indigo Restaurant &amp; Cocktail Lounge
            </p>
          </header>

          <nav aria-label="Indigo links" className="mt-8">
            <ul className="flex flex-col gap-3">
              {fromQr && (
                <li>
                  <RewardsLink href={links.rewards} className={primaryRow} />
                </li>
              )}
              <li>
                <a href={links.menu} className={quietRow}>
                  <MenuIcon />
                  <span>View menu</span>
                </a>
              </li>
              <li>
                {fromQr ? (
                  <WifiConnect className={quietRow} pageId={PAGE_ID} />
                ) : (
                  <div aria-disabled="true" className={`${rowBase} cursor-default border border-dashed border-plaster/[0.14] bg-night text-plaster/60`}>
                    <WifiIcon className="h-[22px] w-[22px] shrink-0 text-vein/60" />
                    <span>Connect to Wi-Fi</span>
                    <span className="ml-auto shrink-0 rounded-full border border-vein/40 px-2.5 py-0.5 text-xs font-medium text-vein">
                      Available at Indigo
                    </span>
                  </div>
                )}
              </li>
              <li>
                <Link href={links.reserve} className={quietRow}>
                  <CalendarIcon />
                  <span>Reserve a table</span>
                </Link>
              </li>
              <li>
                <Link href={links.review} className={quietRow}>
                  <StarIcon />
                  <span>Leave a review</span>
                </Link>
              </li>
              <li>
                <div aria-disabled="true" className={`${rowBase} cursor-default border border-dashed border-plaster/[0.14] bg-night py-3 text-plaster/60`}>
                  <BagIcon className="h-[22px] w-[22px] shrink-0 text-vein/60" />
                  <span className="flex flex-col">
                    <span>Indigo by Fortys merch</span>
                    <span className="text-[0.8125rem] font-normal text-vein/80">Bring a little Indigo home.</span>
                  </span>
                  <span className="ml-auto shrink-0 rounded-full border border-vein/40 px-2.5 py-0.5 text-xs font-medium text-vein">
                    Coming soon
                  </span>
                </div>
              </li>
            </ul>

            {!fromQr && (
              <p className="text-balance mx-auto mt-5 max-w-[19rem] text-center text-sm leading-relaxed text-vein">
                <QrIcon className="mr-1.5 inline-block h-4 w-4 -translate-y-px align-middle text-brass-300" />
                Visiting us? Scan the QR code at the entrance to earn rewards.
              </p>
            )}
          </nav>

          {/* Flyers from /events/events.json (Apache static folder, outside this app). */}
          <UpcomingEvents pageId={PAGE_ID} />

          <footer className="mt-auto flex flex-col items-center gap-4 pt-10">
            {socials.length > 0 && (
              <ul className="flex items-center justify-center gap-3" aria-label="Indigo by Fortys on social media">
                {socials.map(({ href, label, Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Indigo by Fortys on ${label}`}
                      className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-plaster/20 bg-night text-brass-300 transition-colors hover:border-brass-300"
                    >
                      <Icon className="h-6 w-6" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/privacy" className="inline-flex min-h-[44px] items-center rounded-md px-2 text-sm text-vein underline-offset-4 hover:text-plaster hover:underline">
              Privacy
            </Link>
          </footer>
        </main>
      </div>

      {artend.enabled && (
        <ArtendPopup
          label={artend.label}
          title={artend.title}
          body={artend.body}
          cta={artend.cta}
          pageId={PAGE_ID}
          fallbackFocusId={TITLE_ID}
        />
      )}
    </>
  );
}
