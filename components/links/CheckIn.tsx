"use client";
// components/links/CheckIn.tsx — returning-guest check-in for the QR version of the links page.
// Mounted once around the page (?from=qr only), so the phone and desktop layouts share one check-in:
// opening the page on a phone that has checked in before IS the visit. The server only counts it
// during opening hours and once per night (POST /api/walkins).
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { lagosTodayIso } from "@/lib/hours";
import { forgetDevice, isKnownDevice, postReturningCheckIn, readNight, saveNight } from "@/lib/walkinDevice";

export type CheckInState =
  | { stage: "new" }
  | { stage: "checking" }
  | { stage: "in"; firstName: string; rewardWaiting: boolean }
  | { stage: "closed"; firstName: string }
  | { stage: "failed" }; // offline or server error: offer the button to /welcome instead

type CheckIn = { state: CheckInState; forget: () => void };
const CheckInContext = createContext<CheckIn | null>(null);

/** null on the normal version of the page, which never checks anyone in. */
export const useCheckIn = () => useContext(CheckInContext);

/** `known`: the server saw this phone's cookie, so the right version is shown from the first paint. */
export function CheckInProvider({ known, children }: { known: boolean; children: React.ReactNode }) {
  const [state, setState] = useState<CheckInState>({ stage: known ? "checking" : "new" });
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

  const forget = () => { void forgetDevice(); setState({ stage: "new" }); };
  return <CheckInContext.Provider value={{ state, forget }}>{children}</CheckInContext.Provider>;
}
