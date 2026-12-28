"use client";
// components/links/DesktopActions.tsx — the bar of buttons across the desktop links page.
// Exactly one button is brass, always the first: Reserve a table, or on the QR version the free
// appetizer until the guest is recognised (then DesktopHome's panel greets them instead).
import Link from "next/link";
import WifiConnect from "@/components/links/WifiConnect";
import { useCheckIn } from "@/components/links/CheckIn";
import { CalendarIcon, GiftIcon, MenuIcon, StarIcon, WifiIcon } from "@/components/links/icons";

type Props = { links: { menu: string; reserve: string; review: string; rewards: string }; pageId: string };

const segment =
  "group flex h-full w-full items-center gap-4 px-6 py-5 text-left transition-colors duration-150 " +
  "focus-visible:ring-inset focus-visible:!ring-offset-0 xl:px-8 [&>svg]:h-7 [&>svg]:w-7 [&>svg]:shrink-0";
const brass = `${segment} bg-brass-500 text-night hover:bg-brass-300 active:bg-brass-500 focus-visible:!ring-4 focus-visible:!ring-night`;
const strong = `${segment} bg-night-lift text-plaster hover:bg-[#3A1A60] active:bg-night-lift [&>svg]:text-brass-300`;
const quiet = `${segment} bg-night-raised text-plaster hover:bg-night-lift active:bg-night-raised [&>svg]:text-brass-300`;

export default function DesktopActions({ links, pageId }: Props) {
  const checkIn = useCheckIn();
  const stage = checkIn?.state.stage;
  const offer = stage === "new" || stage === "failed";
  // Five buttons need the room: icons go above the labels until xl.
  const stack = offer ? " max-xl:flex-col max-xl:items-start max-xl:justify-center max-xl:gap-2.5" : "";
  const cols = !checkIn
    ? "grid-cols-[1.7fr_1.3fr_1fr]"
    : offer
      ? "grid-cols-[1.5fr_1.1fr_1fr_1fr_1fr]"
      : "grid-cols-[1.6fr_1.2fr_1fr_1fr]";

  return (
    <nav aria-label="Indigo links">
      <ul className={`grid min-h-[7rem] gap-px bg-plaster/[0.16] xl:[&>li:first-child>*]:pl-10 ${cols}`}>
        {offer && (
          <li>
            {/* Plain <a>: Next must never prefetch /welcome. */}
            <a href={links.rewards} className={brass + stack}>
              <GiftIcon />
              {stage === "failed" ? (
                <Text label="Welcome back, check in" help="Takes a few seconds" onBrass />
              ) : (
                <Text label="Get your free appetizer" help="New here? It takes 30 seconds." onBrass />
              )}
            </a>
          </li>
        )}
        <li>
          <Link href={links.reserve} className={(offer ? strong : brass) + stack}>
            <CalendarIcon />
            <Text label="Reserve a table" help="Book in 3 quick steps" onBrass={!offer} />
          </Link>
        </li>
        <li>
          <a href={links.menu} className={(offer ? quiet : strong) + stack}>
            <MenuIcon />
            <Text label="View menu" help="Food and cocktails" />
          </a>
        </li>
        {checkIn && (
          <li>
            <WifiConnect className={quiet + stack} pageId={pageId}>
              <WifiIcon />
              <Text label={<>Connect to <span className="whitespace-nowrap">Wi-Fi</span></>} help="Get the password" />
            </WifiConnect>
          </li>
        )}
        <li>
          <a href={links.review} target="_blank" rel="noopener noreferrer" className={quiet + stack}>
            <StarIcon />
            <Text label="Leave a review" help="Opens Google" />
          </a>
        </li>
      </ul>
    </nav>
  );
}

function Text({ label, help, onBrass }: { label: React.ReactNode; help: string; onBrass?: boolean }) {
  return (
    <span className="min-w-0">
      <span className="block text-[1.0625rem] font-semibold leading-snug xl:text-xl">{label}</span>
      <span className={`mt-0.5 block text-sm leading-snug ${onBrass ? "font-medium text-night/80" : "text-vein"}`}>{help}</span>
    </span>
  );
}
