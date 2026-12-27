"use client";
// components/links/RewardsLink.tsx — first item on the links page, only rendered for ?from=qr.
//   - New phone: the "Get your free appetizer" button, to the check-in form on /welcome. A plain <a>,
//     so Next never prefetches /welcome.
//   - Phone that has checked in before: opening the page IS the check-in. The server only counts it
//     during opening hours and once per night (POST /api/walkins).
import { useEffect, useRef, useState } from "react";
import { GiftIcon } from "@/components/links/icons";
import { lagosTodayIso } from "@/lib/hours";
import { forgetDevice, isKnownDevice, postReturningCheckIn, readNight, saveNight } from "@/lib/walkinDevice";

type State =
  | { stage: "new" }
  | { stage: "checking" }
  | { stage: "in"; firstName: string; rewardWaiting: boolean }
  | { stage: "closed"; firstName: string }
  | { stage: "failed" }; // offline or server error: offer the button to /welcome instead

/** `known`: the server saw this phone's cookie, so the right version is shown from the first paint. */
export default function RewardsLink({ href, className, known }: { href: string; className: string; known: boolean }) {
  const [state, setState] = useState<State>({ stage: known ? "checking" : "new" });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function checkIn() {
      if (!isKnownDevice()) return setState({ stage: "new" });
      // Reopened or refreshed after tonight's check-in: nothing to send.
      const tonight = readNight();
      if (tonight?.night === lagosTodayIso()) return setState({ stage: "in", firstName: tonight.firstName, rewardWaiting: false });

      setState({ stage: "checking" });
      try {
        const res = await postReturningCheckIn("indigo");
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          await forgetDevice(); // not recognised any more: back to the form
          return setState({ stage: "new" });
        }
        if (!res.ok) return setState({ stage: "failed" });
        if (data.closed) return setState({ stage: "closed", firstName: data.firstName });
        saveNight({ night: data.night, firstName: data.firstName });
        setState({ stage: "in", firstName: data.firstName, rewardWaiting: data.reward === "unclaimed" });
      } catch {
        setState({ stage: "failed" });
      }
    }

    // Browsers may load a page in the background before anyone opens it: that isn't a visit.
    const doc = document as Document & { prerendering?: boolean };
    if (doc.prerendering) document.addEventListener("prerenderingchange", () => void checkIn(), { once: true });
    else void checkIn();
  }, []);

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

  const name = "firstName" in state && state.firstName ? `, ${state.firstName}` : "";
  return (
    <div className="min-h-[58px] rounded-2xl border border-brass-300/60 bg-night-raised px-5 py-4 text-plaster">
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
          onClick={() => { void forgetDevice(); setState({ stage: "new" }); }}
          className="ml-[38px] mt-1 inline-flex min-h-[44px] items-center rounded-md text-sm text-brass-300 underline underline-offset-4 hover:text-plaster"
        >
          Not you?
        </button>
      )}
    </div>
  );
}
