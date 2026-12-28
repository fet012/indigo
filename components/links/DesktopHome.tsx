// components/links/DesktopHome.tsx — the links page from 1024px up (phones keep the list in app/page.tsx).
// One screen: the bar photo, a solid panel saying what and when, and one bar of buttons under it.
// Text never sits on the photo itself. The full events list follows only when there is more than one.
import Image from "next/image";
import Link from "next/link";
import DesktopActions from "@/components/links/DesktopActions";
import PhotosButton from "@/components/links/PhotosButton";
import { CheckInStatus } from "@/components/links/RewardsLink";
import { AllEvents, NextEvent } from "@/components/links/UpcomingEvents";
import { QrIcon } from "@/components/links/icons";
import { hoursSummary } from "@/lib/hours";
import { venueConfig } from "@/lib/venue.config";

const HERO = "/links/hero-bar.jpg";

type Props = {
  fromQr: boolean;
  pageId: string;
  titleId: string;
  /** The social icons list, shared with the phone footer. */
  socials: React.ReactNode;
};

export default function DesktopHome({ fromQr, pageId, titleId, socials }: Props) {
  return (
    <main className="hidden lg:block">
      {/* The photo is lazy so phones never download it; this gives desktops an early start on it. */}
      <link rel="preload" as="image" href={HERO} media="(min-width: 1024px)" />

      {/* The QR version needs more height for the "Welcome back" message. */}
      <div className={`flex h-dvh flex-col ${fromQr ? "min-h-[760px]" : "min-h-[600px]"}`}>
        <div className="flex shrink-0 items-center justify-between bg-night px-8 py-3 xl:px-10">
          <Image src="/links/logo.jpg" alt="Indigo by Fortys logo" width={320} height={320} className="h-12 w-12 rounded-full bg-white object-cover" />
          <div className="flex items-center gap-5">
            <PhotosButton />
            {socials}
          </div>
        </div>

        <div className="relative flex min-h-0 flex-1 items-stretch justify-between overflow-hidden bg-night-raised">
          <Image
            src={HERO}
            alt="The bar at Indigo: the lit sign between arched shelves of bottles"
            fill
            loading="lazy"
            sizes="100vw"
            className="object-cover object-[50%_38%] motion-safe:animate-fade-in motion-safe:[animation-duration:700ms]"
          />

          <div className="relative flex w-[clamp(20rem,31vw,32rem)] flex-col overflow-y-auto bg-night px-8 py-6 xl:px-10">
            {/* Auto margins centre it, and still let it scroll from the top on a very short window. */}
            <div className="my-auto">
              <h1 id={titleId} tabIndex={-1} className="text-balance font-sans text-[clamp(2.5rem,3.9vw,4.25rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-plaster outline-none focus-visible:ring-0 focus-visible:ring-offset-0">
                {venueConfig.name}
              </h1>
              <p className="text-balance mt-5 text-lg leading-snug text-plaster">Indigo Restaurant &amp; Cocktail Lounge</p>
              <p className="text-balance mt-2 text-base text-vein">Open {hoursSummary()}</p>
              {fromQr && <CheckInStatus className="mt-6" />}
            </div>
          </div>

          <NextEvent />
        </div>

        <DesktopActions links={venueConfig.links} pageId={pageId} />

        <div className="flex shrink-0 items-center justify-between gap-6 bg-night px-8 text-[0.8125rem] text-vein xl:px-10 xl:text-sm">
          <ul className="flex flex-wrap items-center gap-x-6">
            {!fromQr && (
              <li className="flex items-center gap-2">
                <QrIcon className="h-4 w-4 shrink-0 text-brass-300" />
                Visiting us? Scan the QR code at the entrance to earn rewards.
              </li>
            )}
            {!fromQr && <li>Wi-Fi available at Indigo</li>}
            <li>Merch coming soon</li>
          </ul>
          <Link href="/privacy" className="inline-flex min-h-[44px] shrink-0 items-center rounded-md px-2 underline-offset-4 hover:text-plaster hover:underline">
            Privacy
          </Link>
        </div>
      </div>

      <AllEvents />
    </main>
  );
}
