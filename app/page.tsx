// app/page.tsx — links page at "/": cover, profile, and the venue's main links.
// Below 1024px: the vertical list in this file. From 1024px: components/links/DesktopHome.tsx. Both are in
// the HTML and CSS shows one; the check-in and the events file are shared, so each still runs once.
// Phone button order (keep it):
//   Normal (/):        View menu, Connect to Wi-Fi (disabled, "Available at Indigo"), Reserve a table,
//                      Leave a review, Merch (disabled, "Coming soon"), then the "Visiting us?…" line.
//   QR (/?from=qr):    Get your free appetizer / Welcome back (checks a returning guest in), View menu, Connect to Wi-Fi,
//                      Reserve a table, Leave a review, Merch (disabled, "Coming soon").
//   Both, after that:  Upcoming events, social icons, Privacy.
// The rewards item only appears for ?from=qr, i.e. the QR code at the venue. For a phone that has
// checked in before, opening that page logs the visit (components/links/CheckIn.tsx).
// The menu (/menu/) is a static folder served by Apache, outside this app: plain <a>, never a route.
// Links and the ARTEND pop-up text live in lib/venue.config.ts.
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { appUrl } from "@/lib/unsubscribe";
import { venueConfig } from "@/lib/venue.config";
import { WALKIN_KNOWN_COOKIE } from "@/lib/walkinDevice";
import RewardsLink from "@/components/links/RewardsLink";
import PhotosButton from "@/components/links/PhotosButton";
import WifiConnect from "@/components/links/WifiConnect";
import UpcomingEvents, { EventsProvider } from "@/components/links/UpcomingEvents";
import { CheckInProvider } from "@/components/links/CheckIn";
import DesktopHome from "@/components/links/DesktopHome";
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

// Structured data for Google: only facts shown on this page. Address and phone aren't on it,
// so they are left out (Google's rule), which is why this is Organization and not Restaurant.
function structuredData() {
  const base = appUrl();
  const { instagram, tiktok, x } = venueConfig.links;
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${base}/#website`, url: `${base}/`, name: venueConfig.name, publisher: { "@id": `${base}/#organization` } },
      {
        "@type": "Organization",
        "@id": `${base}/#organization`,
        name: venueConfig.name,
        url: `${base}/`,
        logo: `${base}/links/logo.jpg`,
        image: `${base}/links/cover.jpg`,
        sameAs: [instagram, tiktok, x].filter((href) => href.trim() !== ""),
      },
    ],
  };
}

// Browser bars match the page.
export const viewport: Viewport = { themeColor: "#18012E" };

const PAGE_ID = "links-page";
const TITLE_ID = "links-title";
const DESKTOP_TITLE_ID = "links-title-desktop";
const TITLE_IDS = [TITLE_ID, DESKTOP_TITLE_ID];

// Every quiet link shares one shape; the rewards link is the one brass button. All fills are solid,
// so the background pattern never shows through a button.
const rowBase =
  "flex min-h-[58px] w-full items-center gap-4 rounded-2xl px-5 text-[0.9375rem] font-medium leading-snug";
const quietRow =
  `${rowBase} border border-plaster/[0.16] bg-night-raised text-plaster transition-[background-color,border-color,transform] duration-150 active:scale-[0.985] ` +
  "hover:border-brass-300/60 hover:bg-night-lift [&>svg]:shrink-0 [&>svg]:text-brass-300";
const primaryRow =
  `${rowBase} bg-brass-500 font-semibold text-night ` +
  "transition-[background-color,transform] duration-150 hover:bg-brass-300 active:scale-[0.985] [&>svg]:shrink-0";
// Not available here (Wi-Fi on the normal version) or not yet (merch).
const idleRow = `${rowBase} cursor-default border border-dashed border-plaster/20 bg-night py-2.5 text-plaster/70`;
const note = "text-[0.8125rem] font-normal text-vein";

export default function LinksPage({ searchParams }: { searchParams: { [key: string]: string | string[] | undefined } }) {
  const fromQr = searchParams.from === "qr";
  const { links, artend } = venueConfig;
  // Same style for every icon; any link left empty in venue.config is hidden.
  const socials = [
    { href: links.instagram, label: "Instagram", Icon: InstagramIcon },
    { href: links.tiktok, label: "TikTok", Icon: TikTokIcon },
    { href: links.x, label: "X", Icon: XIcon },
  ].filter((s) => s.href.trim() !== "");

  const socialList = socials.length > 0 && (
  <ul className="flex items-center justify-center gap-3" aria-label="Indigo by Fortys on social media">
    {socials.map(({ href, label, Icon }) => (
      <li key={label}>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Indigo by Fortys on ${label}`}
          className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-plaster/20 bg-night text-brass-300 transition-[border-color,background-color,transform] duration-150 hover:border-brass-300 hover:bg-night-lift active:scale-95"
        >
          <Icon className="h-6 w-6" />
        </a>
      </li>
    ))}
  </ul>
  );

  const page = (
    <EventsProvider pageId={PAGE_ID}>
      <div
        id={PAGE_ID}
        className="relative isolate flex min-h-dvh flex-col bg-night text-plaster [&_*:focus-visible]:ring-brass-300 [&_*:focus-visible]:ring-offset-night"
        style={{ backgroundImage: ICON_PATTERN, backgroundSize: ICON_PATTERN_SIZE, backgroundRepeat: "repeat" }}
      >

        {/* Top bar, placed like the header button on /reservations (SiteShell). */}
        <div className="flex justify-end px-5 pb-1 pt-5 md:px-10 md:pt-8 lg:hidden">
          <PhotosButton />
        </div>

        <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col px-4 pb-8 pt-3 sm:pt-6 lg:hidden">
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
                className="h-full w-full object-cover motion-safe:animate-lights-on"
              />
              <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-night/85 to-transparent" />
              <div aria-hidden className="pointer-events-none absolute inset-[7px] border border-brass-300/45 motion-safe:animate-trim-rise"
                style={{ borderRadius: "50% 50% 12px 12px / 50% 50% 12px 12px" }} />
            </div>

            <div className="absolute bottom-0 left-1/2 h-[104px] w-[104px] -translate-x-1/2 translate-y-1/2 overflow-hidden rounded-full border-4 border-night bg-white ring-1 ring-brass-300/60">
              <Image src="/links/logo.jpg" alt="Indigo by Fortys logo" width={320} height={320} className="h-full w-full object-cover" />
            </div>
          </div>

          <header className="mt-[68px] text-center motion-safe:animate-fade-up motion-safe:[animation-duration:600ms]">
            <h1 id={TITLE_ID} tabIndex={-1} className="font-sans text-[clamp(2.125rem,10.2vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-plaster outline-none focus-visible:ring-0 focus-visible:ring-offset-0">
              {venueConfig.name}
            </h1>
            <p className="text-balance mx-auto mt-2 max-w-[20rem] text-[0.9375rem] leading-relaxed text-vein">
              Indigo Restaurant &amp; Cocktail Lounge
            </p>
          </header>

          <nav aria-label="Indigo links" className="mt-8 motion-safe:animate-fade-up motion-safe:[animation-delay:90ms] motion-safe:[animation-duration:600ms]">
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
                  <div aria-disabled="true" className={idleRow}>
                    <WifiIcon className="h-[22px] w-[22px] shrink-0 text-vein/70" />
                    <span className="flex flex-col">
                      <span>Connect to Wi-Fi</span>
                      <span className={note}>Available at Indigo</span>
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
                <a href={links.review} target="_blank" rel="noopener noreferrer" className={quietRow}>
                  <StarIcon />
                  <span>Leave a review</span>
                </a>
              </li>
              <li>
                <div aria-disabled="true" className={idleRow}>
                  <BagIcon className="h-[22px] w-[22px] shrink-0 text-vein/70" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span>Indigo by Fortys merch</span>
                      <span className="text-[0.8125rem] text-brass-300">Coming soon</span>
                    </span>
                    <span className={note}>Bring a little Indigo home.</span>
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
          <UpcomingEvents />

          <footer className="mt-auto flex flex-col items-center gap-4 pt-10">
            {socialList}
            <Link href="/privacy" className="inline-flex min-h-[44px] items-center rounded-md px-2 text-sm text-vein underline-offset-4 hover:text-plaster hover:underline">
              Privacy
            </Link>
          </footer>
        </main>

        <DesktopHome fromQr={fromQr} pageId={PAGE_ID} titleId={DESKTOP_TITLE_ID} socials={socialList} />
      </div>
    </EventsProvider>
  );

  return (
    <>
      {fromQr ? <CheckInProvider known={cookies().has(WALKIN_KNOWN_COOKIE)}>{page}</CheckInProvider> : page}

      {artend.enabled && (
        <ArtendPopup
          label={artend.label}
          title={artend.title}
          body={artend.body}
          cta={artend.cta}
          pageId={PAGE_ID}
          fallbackFocusIds={TITLE_IDS}
        />
      )}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData()).replace(/</g, "\\u003c") }} />
    </>
  );
}
