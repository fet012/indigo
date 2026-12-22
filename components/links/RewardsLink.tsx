"use client";
// components/links/RewardsLink.tsx — "Get your free appetizer" on the links page (only rendered for ?from=qr).
// A device that has checked in before (walk-in token in localStorage) sees "Welcome back, check in".
// This only reads the token: the visit is logged by /welcome, never here. A plain <a>, so Next
// never prefetches /welcome.
import { useEffect, useState } from "react";
import { GiftIcon } from "@/components/links/icons";

// Same key as components/WalkInForm.tsx.
const WALKIN_TOKEN_KEY = "indigo_walkin_token";

export default function RewardsLink({ href, className }: { href: string; className: string }) {
  const [returning, setReturning] = useState(false);

  useEffect(() => {
    try {
      setReturning(!!localStorage.getItem(WALKIN_TOKEN_KEY));
    } catch {
      /* storage blocked: keep the first-visit label */
    }
  }, []);

  return (
    <a href={href} className={className}>
      <GiftIcon />
      {returning ? (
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
