"use client";
// components/links/RewardsLink.tsx — first item on the links page, only rendered for ?from=qr.
//   - New phone: the "Get your free appetizer" button, to the check-in form on /welcome. A plain <a>,
//     so Next never prefetches /welcome.
//   - Phone that has checked in before: the check-in's status (components/links/CheckIn.tsx does it).
import { useCheckIn } from "@/components/links/CheckIn";
import { GiftIcon } from "@/components/links/icons";

/** Phones: the button or the status, in the same place. */
export default function RewardsLink({ href, className }: { href: string; className: string }) {
  const checkIn = useCheckIn();
  if (!checkIn) return null;
  const { state } = checkIn;

  if (state.stage === "new" || state.stage === "failed") {
    return (
      <a href={href} className={className}>
        <GiftIcon />
        {state.stage === "failed" ? (
          <span>Welcome back, check in</span>
        ) : (
          <span className="flex flex-col">
            <span>Get your free appetizer</span>
            <span className="text-[0.8125rem] font-medium text-night/80">New here? It takes 30 seconds.</span>
          </span>
        )}
      </a>
    );
  }

  return <CheckInStatus />;
}

/** "Welcome back, <name>" panel; nothing for a new phone. Desktop shows it on its own. */
export function CheckInStatus({ className = "" }: { className?: string }) {
  const checkIn = useCheckIn();
  if (!checkIn) return null;
  const { state, forget } = checkIn;
  if (state.stage === "new" || state.stage === "failed") return null;

  const name = "firstName" in state && state.firstName ? `, ${state.firstName}` : "";
  return (
    <div className={`min-h-[58px] rounded-2xl border border-brass-300/60 bg-night-raised px-5 py-4 text-plaster ${className}`}>
      <div role="status" className="flex items-start gap-4">
        <svg className="mt-0.5 h-[22px] w-[22px] shrink-0 text-brass-300" fill="none" stroke="currentColor" strokeWidth="2.25" viewBox="0 0 24 24" aria-hidden>
          {state.stage === "in" ? (
            <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1}
              className="motion-safe:animate-draw motion-safe:[animation-duration:260ms]" />
          ) : (
            <path d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" strokeLinecap="round" strokeLinejoin="round" />
          )}
        </svg>
        {state.stage === "checking" ? (
          <p className="text-[0.9375rem] font-medium leading-relaxed">Welcome back. Checking you in…</p>
        ) : (
          <div className="min-w-0">
            <p className="text-base font-semibold leading-snug [overflow-wrap:anywhere]">Welcome back{name}</p>
            <p className="mt-1 text-[0.9375rem] leading-relaxed text-vein">
              {state.stage === "closed"
                ? "We're closed right now. Scan again when we're open and we'll check you in."
                : state.rewardWaiting
                  ? "You're checked in. Your free appetizer is waiting: give your host your name and phone number."
                  : "You're checked in. Enjoy your evening."}
            </p>
          </div>
        )}
      </div>
      {state.stage !== "checking" && (
        <button
          type="button"
          onClick={forget}
          className="ml-[38px] mt-1 inline-flex min-h-[44px] items-center rounded-md text-sm text-brass-300 underline underline-offset-4 hover:text-plaster"
        >
          Not you?
        </button>
      )}
    </div>
  );
}
