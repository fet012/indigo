"use client";
import { useState } from "react";
import Link from "next/link";
import { btnPrimary, btnText } from "@/lib/ui";

const card = "w-full max-w-[34rem] rounded-[1.5rem] bg-porcelain p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.35)] sm:p-10 motion-safe:animate-fade-up";
const h1 = "font-display text-[2rem] font-semibold leading-tight text-indigo-950 md:text-[2.5rem]";
const body = "mt-3 text-[0.9375rem] leading-relaxed text-muted";

type State = "confirm" | "unsubscribed" | "resubscribed";

export default function UnsubscribeForm({ token, email }: { token: string; email: string | null }) {
  const [state, setState] = useState<State>("confirm");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!email) {
    return (
      <section className={card}>
        <h1 className={h1}>Link not recognised</h1>
        <p className={body}>
          This unsubscribe link is incomplete or invalid. Please use the button in your most recent email from Indigo.
        </p>
      </section>
    );
  }

  async function submit(action: "unsubscribe" | "resubscribe") {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/unsubscribe?t=${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error();
      setState(action === "unsubscribe" ? "unsubscribed" : "resubscribed");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const who = <span className="break-all font-medium text-ink">{email}</span>;

  return (
    <section className={card} aria-live="polite">
      {state === "confirm" && (
        <>
          <h1 className={h1}>Unsubscribe from Indigo emails?</h1>
          <p className={body}>
            {who} will no longer receive news, offers or birthday messages from Indigo by Fortys. You&apos;ll still get
            confirmations for reservations you make.
          </p>
          <button type="button" disabled={busy} aria-busy={busy} onClick={() => submit("unsubscribe")} className={`${btnPrimary} mt-8 w-full`}>
            {busy ? "Unsubscribing…" : "Unsubscribe"}
          </button>
          <Link href="/reservations" className={`${btnText} mt-3 justify-center`}>Keep me subscribed</Link>
        </>
      )}

      {state === "unsubscribed" && (
        <>
          <h1 className={h1}>You&apos;re unsubscribed</h1>
          <p className={body}>{who} won&apos;t receive marketing or birthday emails from Indigo anymore.</p>
          <button type="button" disabled={busy} onClick={() => submit("resubscribe")} className={`${btnText} mt-6 justify-center`}>
            Changed your mind? Resubscribe
          </button>
        </>
      )}

      {state === "resubscribed" && (
        <>
          <h1 className={h1}>Welcome back</h1>
          <p className={body}>{who} is subscribed to Indigo emails again.</p>
          <Link href="/reservations" className={`${btnPrimary} mt-8 w-full`}>Reserve a table</Link>
        </>
      )}

      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
    </section>
  );
}
