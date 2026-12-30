"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import SiteShell from "@/components/reservations/SiteShell";
import StepIndicator from "@/components/reservations/StepIndicator";
import PhoneInput from "@/components/PhoneInput";
import BirthdayInput from "@/components/BirthdayInput";
import { venueConfig } from "@/lib/venue.config";
import { isClosedDay } from "@/lib/hours";
import { formatBirthday, toBirthday } from "@/lib/birthday";
import { DEFAULT_PHONE_COUNTRY, normalizePhone } from "@/lib/phone";
import { FAKE_EMAIL_MESSAGE, isFakeEmail } from "@/lib/fakeEmail";
import { labelCls, fieldCls, selectCls, btnPrimary, btnSecondary, btnText, errorTextCls } from "@/components/reservations/ui";
import { addToCalendarHref } from "@/lib/calendar";

// ---------- helpers (Lagos time: UTC+1, no DST) ----------
const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const lagosNow = () => new Date(Date.now() + LAGOS_OFFSET_MS);
const lagosToday = () => lagosNow().toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const formatTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const OCCASIONS = ["Casual Dining", "Birthday", "Anniversary", "Date Night", "Business", "First Date", "Graduation", "Other"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Slot = { time: string; available: boolean };
type SlotsState = "idle" | "closed" | "full" | "loading" | "ready" | "error";

type Guest = {
  title: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneCountry: string;
  phone: string;
  occasion: string;
  occasionOther: string;
  dobMonth: string;
  dobDay: string;
  specialRequests: string;
};
type ErrorKey = "firstName" | "lastName" | "phone" | "email" | "occasionOther";
type GuestErrors = Partial<Record<ErrorKey, string>>;
const ERROR_ORDER: ErrorKey[] = ["firstName", "lastName", "phone", "email", "occasionOther"];

const EMPTY_GUEST: Guest = {
  title: "", firstName: "", lastName: "", email: "", phoneCountry: DEFAULT_PHONE_COUNTRY, phone: "",
  occasion: "", occasionOther: "", dobMonth: "", dobDay: "", specialRequests: "",
};

function validateGuest(g: Guest): GuestErrors {
  const e: GuestErrors = {};
  if (!g.firstName.trim()) e.firstName = "Enter your first name.";
  if (!g.lastName.trim()) e.lastName = "Enter your last name.";
  if (!normalizePhone(g.phoneCountry, g.phone)) e.phone = "Enter a valid phone number, e.g. 0803 123 4567.";
  if (!EMAIL_RE.test(g.email.trim())) e.email = "Enter your full email address, including the @ part.";
  else if (isFakeEmail(g.email)) e.email = FAKE_EMAIL_MESSAGE.booking;
  if (g.occasion === "Other" && !g.occasionOther.trim()) e.occasionOther = "Tell us the occasion, or pick one above.";
  return e;
}

const Chevron = () => (
  <svg className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
  </svg>
);

export default function BookingPage() {
  const [step, setStep] = useState(1);

  // Step 1: search
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [partySize, setPartySize] = useState(2);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsState, setSlotsState] = useState<SlotsState>("idle");
  const [slotNotice, setSlotNotice] = useState("");
  const [seatsLeft, setSeatsLeft] = useState<number | null>(null);
  const requestId = useRef(0);

  // Step 2: details
  const [guest, setGuest] = useState<Guest>(EMPTY_GUEST);
  const [guestErrors, setGuestErrors] = useState<GuestErrors>({});
  const [triedReview, setTriedReview] = useState(false);

  // Step 3: confirm
  const [agreed, setAgreed] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const closeRules = useCallback(() => setShowRules(false), []);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState<{ reference: string; manageToken: string } | null>(null);

  // On step change: scroll up and move focus to the new heading (keyboard + screen readers).
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    window.scrollTo({ top: 0 });
    headingRef.current?.focus();
  }, [step]);

  // Computed after mount, not during render: the page HTML is prerendered at build time, and
  // React keeps the server's `min` attribute on hydration, so a render-time date goes stale.
  const [today, setToday] = useState("");
  useEffect(() => {
    const refresh = () => setToday(lagosToday());
    refresh();
    const id = setInterval(refresh, 60_000); // roll over at midnight if the tab stays open
    return () => clearInterval(id);
  }, []);
  const maxDate = today ? addDays(today, venueConfig.booking.maxWindowDays) : "";

  // A slot is bookable if it's free and respects the minimum notice period.
  const now = lagosNow();
  const earliestToday = now.getUTCHours() * 60 + now.getUTCMinutes() + venueConfig.booking.minNoticeHours * 60;
  const bookable = (s: Slot) => s.available && (date !== today || toMinutes(s.time) >= earliestToday);
  const bookableCount = slots.filter(bookable).length;

  async function loadSlots(newDate: string, party: number) {
    const id = ++requestId.current;
    if (!newDate) { setSlotsState("idle"); setSlots([]); return; }
    if (isClosedDay(newDate)) { setSlotsState("closed"); setSlots([]); setTime(""); return; }
    setSlotsState("loading");
    try {
      const res = await fetch(`/api/availability?date=${newDate}&party=${party}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (id !== requestId.current) return; // superseded by a newer request
      // Daily capacity reached: no times at all, just the fully-booked message.
      if (data.isFullyBooked) { setSlots([]); setSlotsState("full"); setTime(""); return; }
      setSeatsLeft(typeof data.remaining === "number" ? data.remaining : null);
      const list: Slot[] = data.slots || [];
      setSlots(list);
      setSlotsState("ready");
      setTime((t) => (list.some((s) => s.time === t && s.available) ? t : ""));
    } catch {
      if (id === requestId.current) setSlotsState("error");
    }
  }

  const setG = <K extends keyof Guest>(k: K, v: Guest[K]) => {
    const next = { ...guest, [k]: v };
    setGuest(next);
    if (triedReview) setGuestErrors(validateGuest(next));
  };

  function goToReview() {
    setTriedReview(true);
    const errs = validateGuest(guest);
    setGuestErrors(errs);
    const first = ERROR_ORDER.find((k) => errs[k]);
    if (first) { document.getElementById(first)?.focus(); return; }
    setStep(3);
  }

  async function confirm() {
    if (!agreed || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const payload = {
        partySize, date, time,
        guest: {
          title: guest.title || undefined,
          firstName: guest.firstName.trim(),
          lastName: guest.lastName.trim(),
          email: guest.email.trim(),
          phone: normalizePhone(guest.phoneCountry, guest.phone),
          occasion: guest.occasion === "Other" ? guest.occasionOther.trim() : guest.occasion || undefined,
          birthday: toBirthday(guest.dobMonth, guest.dobDay),
          specialRequests: guest.specialRequests.trim() || undefined,
        },
      };
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 409) {
          // Taken while they filled in details: back to search with fresh times.
          setSlotNotice(data.message || "That time was just taken. Please choose another.");
          setTime("");
          loadSlots(date, partySize);
          setStep(1);
        } else {
          setSubmitError(data.message || "We couldn't confirm your booking. Please try again.");
        }
        return;
      }
      setResult({ reference: data.reference, manageToken: data.manageToken });
      setStep(4);
    } catch {
      setSubmitError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function startOver() {
    setStep(1); setDate(""); setTime(""); setPartySize(2); setSlots([]); setSlotsState("idle"); setSlotNotice("");
    setGuest(EMPTY_GUEST); setGuestErrors({}); setTriedReview(false); setAgreed(false); setResult(null);
  }

  const guestName = [guest.title, guest.firstName.trim(), guest.lastName.trim()].filter(Boolean).join(" ");
  const occasionLabel = guest.occasion === "Other" ? guest.occasionOther.trim() : guest.occasion;
  const partyLabel = plural(partySize, "guest", "guests");

  const card = "w-full max-w-[52rem] rounded-[1.5rem] bg-porcelain p-6 shadow-[0_24px_80px_rgba(0,0,0,0.35)] sm:p-10 md:p-12 motion-safe:animate-fade-up";
  const h1 = "font-display text-[2rem] font-semibold leading-tight text-indigo-950 outline-none md:text-[2.5rem]";
  const footer = "mt-8 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between";

  return (
    <SiteShell>
      <StepIndicator current={step} />

      {/* ---------------- STEP 1: SEARCH ---------------- */}
      {step === 1 && (
        <section className={card} aria-labelledby="step-heading">
          <h1 id="step-heading" ref={headingRef} tabIndex={-1} className={h1}>Find a table</h1>

          {slotNotice && (
            <div role="alert" className="mt-6 rounded-input border border-red-200 bg-red-50 p-4 text-[0.9375rem] text-red-800">{slotNotice}</div>
          )}

          <div className="mt-8 grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
            <div>
              {/* Fixed value, shown as text (not an input) so the full name wraps on narrow screens. */}
              <span id="restaurant-label" className={labelCls}>Restaurant</span>
              <p aria-labelledby="restaurant-label" className={`${fieldCls} flex cursor-default items-center py-3 leading-snug`}>
                Indigo Restaurant &amp; Cocktail Lounge
              </p>
            </div>

            <div>
              <label htmlFor="date" className={labelCls}>Date</label>
              <input
                id="date"
                type="date"
                value={date}
                min={today || undefined}
                max={maxDate || undefined}
                onChange={(e) => {
                  setSlotNotice("");
                  const v = e.target.value;
                  // `min`/`max` don't stop a typed date, so reject out-of-range ones here.
                  const live = lagosToday();
                  if (v && (v < live || v > addDays(live, venueConfig.booking.maxWindowDays))) {
                    setSlotNotice(v < live
                      ? "That date has passed. Please choose today or a later date."
                      : `We take reservations up to ${venueConfig.booking.maxWindowDays} days ahead.`);
                    setDate(""); setTime(""); loadSlots("", partySize);
                    return;
                  }
                  setDate(v); loadSlots(v, partySize);
                }}
                className={fieldCls}
              />
            </div>

            <div>
              <label htmlFor="time" className={labelCls}>Time</label>
              <div className="relative">
                <select
                  id="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  disabled={slotsState !== "ready" || bookableCount === 0}
                  className={selectCls}
                >
                  <option value="">{slotsState === "loading" ? "Loading times…" : "Select time"}</option>
                  {slots.map((s) => (
                    <option key={s.time} value={s.time} disabled={!bookable(s)}>
                      {formatTime(s.time)}{bookable(s) ? "" : " · unavailable"}
                    </option>
                  ))}
                </select>
                <Chevron />
              </div>
            </div>

            <div>
              <label htmlFor="party" className={labelCls}>Party size</label>
              <div className="relative">
                <select
                  id="party"
                  value={partySize}
                  onChange={(e) => { const n = Number(e.target.value); setPartySize(n); loadSlots(date, n); }}
                  aria-describedby="party-help"
                  className={selectCls}
                >
                  {Array.from({ length: venueConfig.booking.maxPartySizeOnline }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{plural(n, "Guest", "Guests")}</option>
                  ))}
                </select>
                <Chevron />
              </div>
              <p id="party-help" className="mt-1.5 text-sm text-muted">
                7 or more? Call{" "}
                <a href={`tel:${venueConfig.phone.replace(/\s/g, "")}`} className="font-medium text-indigo-500 underline-offset-4 hover:underline">{venueConfig.phone}</a>
              </p>
            </div>
          </div>

          <div className="mt-6 min-h-[64px] rounded-input border border-line bg-white px-5 py-4 text-[0.9375rem] leading-relaxed text-ink" aria-live="polite">
            {slotsState === "idle" && "Select a date to see available times."}
            {slotsState === "closed" && "Indigo is closed on Mondays. Please choose another day."}
            {slotsState === "full" && (
              <span className="text-red-800">
                Sorry for the inconvenience, but Indigo is fully booked for this date. Please select another date or contact our customer service:{" "}
                <a href={`tel:${venueConfig.phone.replace(/\s/g, "")}`} className="font-semibold underline underline-offset-4">{venueConfig.phone}</a>.
              </span>
            )}
            {slotsState === "loading" && <span className="text-muted">Checking availability…</span>}
            {slotsState === "error" && (
              <>
                We couldn&apos;t load times.{" "}
                <button type="button" onClick={() => loadSlots(date, partySize)} className="font-medium text-indigo-500 underline underline-offset-4">Try again</button>
              </>
            )}
            {slotsState === "ready" && bookableCount === 0 && (
              <>
                {seatsLeft
                  ? <>Indigo only has room for {plural(seatsLeft, "more guest", "more guests")} on {formatDate(date)}. Choose a smaller party or another date, or contact our customer service: </>
                  : <>No tables left for {partyLabel} on {formatDate(date)}. Try another date, or contact our customer service: </>}
                <a href={`tel:${venueConfig.phone.replace(/\s/g, "")}`} className="font-medium text-indigo-500 underline underline-offset-4">{venueConfig.phone}</a>.
              </>
            )}
            {slotsState === "ready" && bookableCount > 0 && !time && (
              <>{plural(bookableCount, "time", "times")} available on {formatDate(date)}. Choose one above.</>
            )}
            {slotsState === "ready" && time && (
              <>
                <span className="font-semibold">{formatDate(date)} at {formatTime(time)}</span>
                <span className="text-muted"> · {partyLabel}</span>
              </>
            )}
          </div>

          <div className="mt-8 flex justify-end">
            <button type="button" disabled={!date || !time} onClick={() => setStep(2)} className={`${btnPrimary} w-full sm:w-auto`}>
              Continue
            </button>
          </div>
        </section>
      )}

      {/* ---------------- STEP 2: DETAILS ---------------- */}
      {step === 2 && (
        <section className={card} aria-labelledby="step-heading">
          <div className="flex items-baseline justify-between gap-4">
            <h1 id="step-heading" ref={headingRef} tabIndex={-1} className={h1}>Guest Details</h1>
            <button type="button" onClick={() => setStep(1)} className={btnText}>Edit Search</button>
          </div>
          <p className="mt-2 text-[0.9375rem] text-muted">{formatDate(date)} at {formatTime(time)} · {partyLabel}</p>

          <form className="mt-8" noValidate onSubmit={(e) => { e.preventDefault(); goToReview(); }}>
            <div className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
              <div>
                <label htmlFor="title" className={labelCls}>Title</label>
                <div className="relative">
                  <select id="title" value={guest.title} onChange={(e) => setG("title", e.target.value)} autoComplete="honorific-prefix" className={selectCls}>
                    <option value="">None</option>
                    <option value="Mr.">Mr.</option>
                    <option value="Mrs.">Mrs.</option>
                    <option value="Ms.">Ms.</option>
                    <option value="Dr.">Dr.</option>
                  </select>
                  <Chevron />
                </div>
              </div>

              <TextField id="firstName" label="First name *" autoComplete="given-name" placeholder="First name"
                value={guest.firstName} onChange={(v) => setG("firstName", v)} error={guestErrors.firstName} />

              <TextField id="lastName" label="Last name *" autoComplete="family-name" placeholder="Last name"
                value={guest.lastName} onChange={(v) => setG("lastName", v)} error={guestErrors.lastName} />

              <div>
                <label htmlFor="phone" className={labelCls}>Phone number *</label>
                <PhoneInput tone="cream" id="phone" country={guest.phoneCountry} phone={guest.phone}
                  onCountryChange={(c) => setG("phoneCountry", c)} onPhoneChange={(v) => setG("phone", v)}
                  invalid={!!guestErrors.phone} describedBy={guestErrors.phone ? "phone-err" : undefined} />
                {guestErrors.phone && <p id="phone-err" className={errorTextCls}>{guestErrors.phone}</p>}
              </div>

              <div className="sm:col-span-2">
                <TextField id="email" label="Email address *" type="email" inputMode="email" autoComplete="email" placeholder="Enter your own email"
                  value={guest.email} onChange={(v) => setG("email", v)} error={guestErrors.email}
                  help="Your confirmation and booking link are sent here." />
              </div>
            </div>

            <fieldset className="mt-10 border-t border-line pt-8">
              <legend className="sr-only">Optional details</legend>
              <p className="font-display text-xl font-semibold text-indigo-950">
                Help us prepare <span className="font-sans text-sm font-normal text-muted">(optional)</span>
              </p>

              <div className="mt-5">
                <span id="occasion-label" className={labelCls}>Occasion</span>
                <div className="flex flex-wrap gap-2" role="group" aria-labelledby="occasion-label">
                  {OCCASIONS.map((o) => {
                    const on = guest.occasion === o;
                    return (
                      <button key={o} type="button" aria-pressed={on} onClick={() => setG("occasion", on ? "" : o)}
                        className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition-colors duration-150 ${on ? "border-indigo-500 bg-indigo-500 text-white" : "border-line bg-white text-ink hover:border-indigo-500"}`}>
                        {o}
                      </button>
                    );
                  })}
                </div>
                {guest.occasion === "Other" && (
                  <div className="mt-3">
                    <TextField id="occasionOther" label="Occasion" hideLabel placeholder="What are you celebrating?" maxLength={60}
                      value={guest.occasionOther} onChange={(v) => setG("occasionOther", v)} error={guestErrors.occasionOther} />
                  </div>
                )}
              </div>

              <div className="mt-6">
                <BirthdayInput selectClassName={selectCls} id="dob" labelClassName={labelCls} month={guest.dobMonth} day={guest.dobDay}
                  onChange={(m, d) => setGuest((g) => ({ ...g, dobMonth: m, dobDay: d }))}
                  help="Day and month only. We may send you something special on your birthday." />
              </div>

              <div className="mt-6">
                <label htmlFor="requests" className={labelCls}>Special requests (allergies, seating)</label>
                <textarea id="requests" rows={3} maxLength={500} placeholder="e.g. Window seat, nut allergy"
                  value={guest.specialRequests} onChange={(e) => setG("specialRequests", e.target.value)}
                  className={`${fieldCls} resize-y py-3`} aria-describedby="requests-count" />
                <p id="requests-count" className="mt-1.5 text-right text-xs tabular-nums text-muted">{guest.specialRequests.length}/500</p>
              </div>
            </fieldset>

            <div className={footer}>
              <button type="button" onClick={() => setStep(1)} className={`${btnText} justify-center sm:justify-start`}>Back</button>
              <button type="submit" className={btnPrimary}>Review</button>
            </div>
          </form>
        </section>
      )}

      {/* ---------------- STEP 3: CONFIRM ---------------- */}
      {step === 3 && (
        <section className={card} aria-labelledby="step-heading">
          <h1 id="step-heading" ref={headingRef} tabIndex={-1} className={h1}>Review &amp; Confirm</h1>

          <div className="mt-8 divide-y divide-line rounded-input border border-line bg-white">
            <SummaryBlock title="Your table" onEdit={() => setStep(1)}>
              <Row label="Date">{formatDate(date)}</Row>
              <Row label="Time">{formatTime(time)}</Row>
              <Row label="Party">{partyLabel}</Row>
            </SummaryBlock>
            <SummaryBlock title="Your details" onEdit={() => setStep(2)}>
              <Row label="Name">{guestName}</Row>
              <Row label="Phone">{normalizePhone(guest.phoneCountry, guest.phone)}</Row>
              <Row label="Email"><span className="break-all">{guest.email.trim()}</span></Row>
              {occasionLabel && <Row label="Occasion">{occasionLabel}</Row>}
              {toBirthday(guest.dobMonth, guest.dobDay) && <Row label="Birthday">{formatBirthday(toBirthday(guest.dobMonth, guest.dobDay))}</Row>}
              {guest.specialRequests.trim() && <Row label="Requests">{guest.specialRequests.trim()}</Row>}
            </SummaryBlock>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-input border border-line bg-cream p-4">
            <input id="agree" type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-indigo-500" />
            <label htmlFor="agree" className="cursor-pointer text-[0.8375rem] leading-relaxed text-ink">
              I accept the{" "}
              <button type="button" onClick={() => setShowRules(true)} className="font-semibold text-indigo-500 underline underline-offset-4 hover:text-indigo-900">
                house rules & cancellation policy
              </button>.
            </label>
          </div>

          {submitError && <div role="alert" className="mt-6 rounded-input border border-red-200 bg-red-50 p-4 text-[0.9375rem] text-red-800">{submitError}</div>}

          <div className={footer}>
            <button type="button" onClick={() => setStep(2)} className={`${btnText} justify-center sm:justify-start`}>Back</button>
            <button type="button" disabled={!agreed || submitting} onClick={confirm} className={btnPrimary} aria-busy={submitting}>
              {submitting && <Spinner />}
              {submitting ? "Confirming…" : "Confirm Reservation"}
            </button>
          </div>
        </section>
      )}

      {/* ---------------- DONE ---------------- */}
      {step === 4 && result && (
        <section className={`${card} max-w-[40rem] text-center`} aria-labelledby="step-heading">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-500">
            <svg className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.25" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
          </div>
          <h1 id="step-heading" ref={headingRef} tabIndex={-1} className={`${h1} mt-6`}>Your table is reserved.</h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
            We look forward to hosting you, {guest.firstName.trim()}. Your confirmation is being sent to{" "}
            <span className="break-all font-medium text-ink">{guest.email.trim()}</span>.
          </p>

          <div className="mt-8 rounded-input border border-line bg-white px-6 py-5">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Booking reference</p>
            <p className="mt-1 font-mono text-2xl font-semibold tracking-wider text-indigo-900">{result.reference}</p>
            <p className="mt-3 text-[0.9375rem] text-ink">{formatDate(date)} · {formatTime(time)} · {partyLabel}</p>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {/* Google Calendar opens in a new tab; on Apple devices the .ics opens Calendar in place. */}
            {(() => {
              const href = addToCalendarHref({ ...result, date, time, partySize });
              const external = href.startsWith("http");
              return (
                <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className={btnPrimary}>Add to Calendar</a>
              );
            })()}
            <a href={`/manage/${result.manageToken}`} className={btnSecondary}>Manage Booking</a>
          </div>
          <button type="button" onClick={startOver} className={`${btnText} mt-4`}>Make another booking</button>
        </section>
      )}

      {showRules && <HouseRulesDialog onClose={closeRules} />}
    </SiteShell>
  );
}

// ---------- small building blocks ----------

function TextField(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  help?: string;
  hideLabel?: boolean;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  placeholder?: string;
  maxLength?: number;
}) {
  const { id, label, value, onChange, error, help, hideLabel, ...rest } = props;
  const describedBy = error ? `${id}-err` : help ? `${id}-help` : undefined;
  return (
    <div>
      <label htmlFor={id} className={hideLabel ? "sr-only" : labelCls}>{label}</label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error || undefined} aria-describedby={describedBy} className={fieldCls} {...rest} />
      {error ? <p id={`${id}-err`} className={errorTextCls}>{error}</p>
        : help ? <p id={`${id}-help`} className="mt-1.5 text-sm text-muted">{help}</p> : null}
    </div>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 motion-safe:animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
      <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function SummaryBlock({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="px-5 py-4 sm:px-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">{title}</h2>
        <button type="button" onClick={onEdit} className={`${btnText} text-sm`} aria-label={`Edit ${title.toLowerCase()}`}>Edit</button>
      </div>
      <dl className="mt-1 space-y-2">{children}</dl>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3 text-[0.9375rem]">
      <dt className="text-muted">{label}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

function HouseRulesDialog({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; opener?.focus(); };
  }, [onClose]);

  const rules: [string, string][] = [
    ["Grace period", "Your table is held for 30 minutes past your booking time. After that it may be given to other guests."],
    ["Dress code", "Smart casual."],
    ["Cancellations", `Please call ${venueConfig.phone}.`],
    ["Outside food & drink", "Not permitted."],
    ["Children", "Welcome, and must be supervised at all times."],
    ["Large parties", `For 7 or more guests, call ${venueConfig.phone}.`],
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="rules-title" onClick={(e) => e.stopPropagation()}
        className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-[1.5rem] bg-porcelain p-6 sm:rounded-[1.5rem] sm:p-8 motion-safe:animate-fade-up">
        <div className="flex items-start justify-between gap-4">
          <h2 id="rules-title" className="font-display text-2xl font-semibold text-indigo-950">House rules</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close house rules"
            className="-mr-2 -mt-1 flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-cream hover:text-ink">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <dl className="mt-5 space-y-4 text-[0.9375rem] leading-relaxed">
          {rules.map(([t, d]) => (
            <div key={t}>
              <dt className="font-semibold text-ink">{t}</dt>
              <dd className="text-muted">{d}</dd>
            </div>
          ))}
        </dl>
        <button type="button" onClick={onClose} className={`${btnPrimary} mt-8 w-full`}>Got it</button>
      </div>
    </div>
  );
}
