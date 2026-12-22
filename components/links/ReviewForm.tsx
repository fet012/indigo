"use client";
// components/links/ReviewForm.tsx — the /review form. Overall rating required; food, service and
// atmosphere optional. Stars are native radio groups (arrow keys, screen-reader labels).
// Has a hidden honeypot field; the API also rate-limits and caps lengths.
import { useState } from "react";
import Link from "next/link";

type Ratings = { rating: number; food: number; service: number; atmosphere: number };
const NAME_MAX = 60;
const MESSAGE_MAX = 1000;
const CONTACT_MAX = 120;

const field =
  "block w-full rounded-2xl border border-plaster/20 bg-night-raised px-4 py-3 text-base text-plaster " +
  "placeholder:text-vein/70 outline-none transition-colors focus:border-brass-300";
const label = "mb-2 block text-[0.9375rem] font-medium text-plaster";

export default function ReviewForm({ googleReviewUrl }: { googleReviewUrl: string | null }) {
  const [name, setName] = useState("");
  const [ratings, setRatings] = useState<Ratings>({ rating: 0, food: 0, service: 0, atmosphere: 0 });
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const setRating = (key: keyof Ratings) => (value: number) => setRatings((r) => ({ ...r, [key]: value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Please enter your name.");
    if (!ratings.rating) return setError("Please choose an overall rating.");

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          rating: ratings.rating,
          food: ratings.food || undefined,
          service: ratings.service || undefined,
          atmosphere: ratings.atmosphere || undefined,
          message: message.trim() || undefined,
          contact: contact.trim() || undefined,
          website: website || undefined,
        }),
      });
      if (res.ok) {
        setDone(true);
        window.scrollTo({ top: 0 });
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Something went wrong. Please try again.");
      }
    } catch {
      setError("You seem to be offline. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <section className="mt-6 text-center" aria-live="polite">
        <h1 className="font-display text-[2.5rem] font-semibold leading-tight">Thank you, {name.trim().split(/\s+/)[0]}.</h1>
        <p className="mx-auto mt-3 max-w-[20rem] text-[0.9375rem] leading-relaxed text-vein">
          Your review goes straight to the Indigo team. We read every one.
        </p>
        {googleReviewUrl && (
          <a href={googleReviewUrl} target="_blank" rel="noopener noreferrer"
            className="mt-8 flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-brass-500 px-5 text-[0.9375rem] font-semibold text-night transition-colors hover:bg-brass-300">
            Share it on Google too
          </a>
        )}
        <Link href="/"
          className="mt-3 flex min-h-[56px] w-full items-center justify-center rounded-2xl border border-plaster/[0.16] bg-night-raised px-5 text-[0.9375rem] font-medium text-plaster transition-colors hover:border-brass-300/60 hover:bg-night-lift">
          Back to Indigo
        </Link>
      </section>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mt-4">
      <h1 className="font-display text-[2.5rem] font-semibold leading-tight">Leave a review</h1>
      <p className="mt-1 text-[0.9375rem] leading-relaxed text-vein">Tell us about your visit. Only our team sees it.</p>

      <div className="mt-7 space-y-6">
        <div>
          <label htmlFor="review-name" className={label}>Your name</label>
          <input id="review-name" autoComplete="name" maxLength={NAME_MAX} value={name}
            onChange={(e) => setName(e.target.value)} className={field} />
        </div>

        <StarRating name="rating" legend="Overall" required value={ratings.rating} onChange={setRating("rating")} />
        <StarRating name="food" legend="Food (optional)" value={ratings.food} onChange={setRating("food")} />
        <StarRating name="service" legend="Service (optional)" value={ratings.service} onChange={setRating("service")} />
        <StarRating name="atmosphere" legend="Atmosphere (optional)" value={ratings.atmosphere} onChange={setRating("atmosphere")} />

        <div>
          <label htmlFor="review-message" className={label}>Your review (optional)</label>
          <textarea id="review-message" rows={5} maxLength={MESSAGE_MAX} value={message}
            onChange={(e) => setMessage(e.target.value)} aria-describedby="review-message-count" className={`${field} resize-y`} />
          <p id="review-message-count" className="mt-1.5 text-right text-xs text-vein">{message.length}/{MESSAGE_MAX}</p>
        </div>

        <div>
          <label htmlFor="review-contact" className={label}>Phone or email (optional)</label>
          <input id="review-contact" autoComplete="email" maxLength={CONTACT_MAX} value={contact}
            onChange={(e) => setContact(e.target.value)} aria-describedby="review-contact-hint" className={field} />
          <p id="review-contact-hint" className="mt-1.5 text-sm text-vein">Only if you&apos;d like us to get back to you.</p>
        </div>

        {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="review-website">Website</label>
          <input id="review-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>
      </div>

      {error && <p role="alert" className="mt-5 text-[0.9375rem] font-medium text-[#FFB4A8]">{error}</p>}

      <button type="submit" disabled={submitting}
        className="mt-7 flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-brass-500 px-5 text-[0.9375rem] font-semibold text-night transition-colors hover:bg-brass-300 disabled:opacity-60">
        {submitting ? "Sending…" : "Send review"}
      </button>
    </form>
  );
}

function StarRating({ name, legend, value, onChange, required = false }: {
  name: string; legend: string; value: number; onChange: (v: number) => void; required?: boolean;
}) {
  return (
    <fieldset>
      <legend className={label}>
        {legend}
        {required && <span className="sr-only"> (required)</span>}
      </legend>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className="relative">
            <input type="radio" id={`${name}-${n}`} name={name} value={n} checked={value === n}
              onChange={() => onChange(n)} required={required} className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            <label htmlFor={`${name}-${n}`}
              className="pointer-events-none flex h-11 w-11 items-center justify-center rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-brass-300">
              <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden
                fill={n <= value ? "#D39A55" : "none"} stroke={n <= value ? "#D39A55" : "#B9AFC6"} strokeWidth="1.4" strokeLinejoin="round">
                <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z" />
              </svg>
              <span className="sr-only">{n} {n === 1 ? "star" : "stars"}</span>
            </label>
          </span>
        ))}
        {!required && value > 0 && (
          <button type="button" onClick={() => onChange(0)}
            className="ml-2 inline-flex min-h-[44px] items-center rounded-md px-2 text-sm text-vein underline-offset-4 hover:text-plaster hover:underline">
            Clear
          </button>
        )}
      </div>
    </fieldset>
  );
}
