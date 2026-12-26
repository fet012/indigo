"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SiteShell, { SITE_PAGE_ID } from "@/components/site/SiteShell";
import ArchCheck from "@/components/site/ArchCheck";
import DateStrip from "@/components/site/DateStrip";
import Sheet from "@/components/links/Sheet";
import StepIndicator from "@/components/site/StepIndicator";
import PhoneInput from "@/components/PhoneInput";
import BirthdayInput from "@/components/BirthdayInput";
import { venueConfig } from "@/lib/venue.config";
import { isClosedDay } from "@/lib/hours";
import { formatBirthday, toBirthday } from "@/lib/birthday";
import { DEFAULT_PHONE_COUNTRY, normalizePhone } from "@/lib/phone";
import { cardCls, headingCls, labelCls, fieldCls, selectCls, choiceCls, btnPrimary, btnSecondary, btnText, errorTextCls } from "@/lib/ui";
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
const slotGrid = "grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7";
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
  if (!EMAIL_RE.test(g.email.trim())) e.email = "Enter a valid email address, e.g. name@example.com.";
  if (g.occasion === "Other" && !g.occasionOther.trim()) e.occasionOther = "Tell us the occasion, or pick one above.";
  return e;
}

const Chevron = () => (
  <svg className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
  </svg>
);

export default function BookingPage() {
  const [step, setStepState] = useState(1);
  const [entrance, setEntrance] = useState("motion-safe:animate-fade-up");
  const setStep = (n: number) => {
    setEntrance(n > step ? "motion-safe:animate-step-next" : "motion-safe:animate-step-back");
    setStepState(n);
  };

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
  const days = useMemo(
    () => (today ? Array.from({ length: venueConfig.booking.maxWindowDays + 1 }, (_, i) => addDays(today, i)) : []),
    [today]
  );
  // The tab was left open past midnight and the chosen day is now yesterday.
  useEffect(() => {
    if (!today || !date || date >= today) return;
    setDate(""); setTime(""); setSlots([]); setSlotsState("idle");
    setSlotNotice("That date has passed. Please choose today or a later date.");
    setEntrance("motion-safe:animate-step-back");
    setStepState((s) => (s < 4 ? 1 : s));
  }, [today, date]);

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

  const card = `${cardCls} ${entrance}`;
  const h1 = headingCls;
  const footer = "mt-8 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between";

  return (
    <SiteShell>
      <StepIndicator current={step} />

      {/* ---------------- STEP 1: SEARCH ---------------- */}
      {step === 1 && (
        <section className={`${card} max-w-[46rem]`} aria-labelledby="step-heading">
          <h1 id="step-heading" ref={headingRef} tabIndex={-1} className={h1}>Find a table</h1>
          <p className="mt-2 text-[0.9375rem] text-muted">Indigo Restaurant &amp; Cocktail Lounge</p>

          {slotNotice && (
            <div role="alert" className="mt-6 rounded-input border border-red-200 bg-red-50 p-4 text-[0.9375rem] text-red-800 motion-safe:animate-fade-up">{slotNotice}</div>
          )}

          <div className="mt-6">
            <fieldset aria-describedby="party-help">
              <legend className={labelCls}>Party size</legend>
              <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${venueConfig.booking.maxPartySizeOnline}, minmax(0, 1fr))` }}>
                {Array.from({ length: venueConfig.booking.maxPartySizeOnline }, (_, i) => i + 1).map((n) => (
                  <label key={n} className="relative">
                    <input type="radio" name="party" value={n} checked={partySize === n} aria-label={plural(n, "guest", "guests")}
                      onChange={() => { setPartySize(n); loadSlots(date, n); }} className="peer sr-only" />
                    <span className={choiceCls} aria-hidden>{n}</span>
                  </label>
                ))}
              </div>
              <p id="party-help" className="mt-2 text-sm text-muted">
                {venueConfig.booking.maxPartySizeOnline + 1} or more? Call{" "}
                <a href={`tel:${venueConfig.phone.replace(/\s/g, "")}`} className="font-medium text-indigo-500 underline-offset-4 hover:underline">{venueConfig.phone}</a>
              </p>
            </fieldset>
          </div>

          <div className="mt-5">
            <DateStrip days={days} value={date} isClosed={isClosedDay}
              onChange={(v) => { setSlotNotice(""); setDate(v); loadSlots(v, partySize); }} />
          </div>

          {/* Two rows tall from the start, so choosing a day doesn't push the button around. */}
          <fieldset className="mt-6 min-h-[172px] min-w-0">
            <legend className={labelCls}>Time</legend>
            {(slotsState === "loading" || slotsState === "ready") && (slots.length > 0 ? bookableCount > 0 || slotsState === "loading" : slotsState === "loading") && (
              <div className={`${slotGrid} transition-opacity duration-200 motion-safe:animate-fade-in ${slotsState === "loading" && slots.length > 0 ? "opacity-50" : ""}`}>
                {slots.length === 0
                  ? Array.from({ length: 14 }, (_, i) => <span key={i} className="h-12 rounded-input bg-line/70 motion-safe:animate-pulse" aria-hidden />)
                  : slots.map((s) => {
                      const free = bookable(s);
                      return (
                        <label key={s.time} className="relative">
                          <input type="radio" name="time" value={s.time} checked={time === s.time} disabled={!free || slotsState === "loading"}
                            aria-label={`${formatTime(s.time)}${free ? "" : ", unavailable"}`} onChange={() => setTime(s.time)} className="peer sr-only" />
                          <span className={`${choiceCls} ${free ? "" : "line-through decoration-1"}`} aria-hidden>{formatTime(s.time)}</span>
                        </label>
                      );
                    })}
              </div>
            )}
            <div className="text-[0.9375rem] leading-relaxed text-ink" aria-live="polite">
              {slotsState === "idle" && <p className="text-muted">Select a date to see available times.</p>}
              {slotsState === "closed" && "Indigo is closed on Mondays. Please choose another day."}
              {slotsState === "full" && (
                <p className="text-red-800">
                  Sorry for the inconvenience, but Indigo is fully booked for this date. Please select another date or contact our customer service:{" "}
                  <a href={`tel:${venueConfig.phone.replace(/\s/g, "")}`} className="font-semibold underline underline-offset-4">{venueConfig.phone}</a>.
                </p>
              )}
              {slotsState === "loading" && <span className="sr-only">Checking availability…</span>}
              {slotsState === "error" && (
                <p>
                  We couldn&apos;t load times.{" "}
                  <button type="button" onClick={() => loadSlots(date, partySize)} className="font-medium text-indigo-500 underline underline-offset-4">Try again</button>
                </p>
              )}
              {slotsState === "ready" && bookableCount === 0 && (
                <p>
                  {seatsLeft
                    ? <>Indigo only has room for {plural(seatsLeft, "more guest", "more guests")} on {formatDate(date)}. Choose a smaller party or another date, or contact our customer service: </>
                    : <>No tables left for {partyLabel} on {formatDate(date)}. Try another date, or contact our customer service: </>}
                  <a href={`tel:${venueConfig.phone.replace(/\s/g, "")}`} className="font-medium text-indigo-500 underline underline-offset-4">{venueConfig.phone}</a>.
                </p>
              )}
              {slotsState === "ready" && bookableCount > 0 && (
                <span className="sr-only">{plural(bookableCount, "time", "times")} available on {formatDate(date)}.</span>
              )}
            </div>
          </fieldset>

          <div className="mt-6 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="min-h-[1.5rem] text-[0.9375rem] text-ink" aria-live="polite">
              {date && time && (
                <span key={`${date}${time}`} className="inline-block motion-safe:animate-fade-in">
                  <span className="font-semibold">{formatDate(date)} at {formatTime(time)}</span>
                  <span className="whitespace-nowrap text-muted"> · {partyLabel}</span>
                </span>
              )}
            </p>
            <button type="button" disabled={!date || !time || slotsState !== "ready"} onClick={() => setStep(2)} className={`${btnPrimary} w-full shrink-0 sm:w-auto`}>
              Continue
            </button>
          </div>
        </section>
      )}

      {/* ---------------- STEP 2: DETAILS ---------------- */}
      {step === 2 && (
        <section className={`${card} max-w-[46rem]`} aria-labelledby="step-heading">
          <div className="flex items-baseline justify-between gap-4">
            <h1 id="step-heading" ref={headingRef} tabIndex={-1} className={h1}>Guest Details</h1>
            <button type="button" onClick={() => setStep(1)} className={btnText}>Edit Search</button>
          </div>
          <p className="mt-2 text-[0.9375rem] text-muted">{formatDate(date)} at {formatTime(time)} <span className="whitespace-nowrap">· {partyLabel}</span></p>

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
                <PhoneInput id="phone" country={guest.phoneCountry} phone={guest.phone}
                  onCountryChange={(c) => setG("phoneCountry", c)} onPhoneChange={(v) => setG("phone", v)}
                  invalid={!!guestErrors.phone} describedBy={guestErrors.phone ? "phone-err" : undefined} />
                {guestErrors.phone && <p id="phone-err" className={errorTextCls}>{guestErrors.phone}</p>}
              </div>

              <div className="sm:col-span-2">
                <TextField id="email" label="Email address *" type="email" inputMode="email" autoComplete="email" placeholder="name@example.com"
                  value={guest.email} onChange={(v) => setG("email", v)} error={guestErrors.email}
                  help="Your confirmation and booking link are sent here." />
              </div>
            </div>

            <fieldset className="mt-10 border-t border-line pt-8">
              <legend className="sr-only">Optional details</legend>
              <p className="font-display text-2xl font-semibold text-indigo-950">
                Help us prepare <span className="font-sans text-sm font-normal text-muted">(optional)</span>
              </p>

              <div className="mt-5">
                <span id="occasion-label" className={labelCls}>Occasion</span>
                <div className="flex flex-wrap gap-2" role="group" aria-labelledby="occasion-label">
                  {OCCASIONS.map((o) => {
                    const on = guest.occasion === o;
                    return (
                      <button key={o} type="button" aria-pressed={on} onClick={() => setG("occasion", on ? "" : o)}
                        className={`min-h-[44px] rounded-full border px-4 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] ${on ? "border-indigo-500 bg-indigo-500 text-white" : "border-edge bg-white text-ink hover:border-indigo-500"}`}>
                        {o}
                      </button>
                    );
                  })}
                </div>
                {guest.occasion === "Other" && (
                  <div className="mt-3 motion-safe:animate-fade-up">
                    <TextField id="occasionOther" label="Occasion" hideLabel placeholder="What are you celebrating?" maxLength={60}
                      value={guest.occasionOther} onChange={(v) => setG("occasionOther", v)} error={guestErrors.occasionOther} />
                  </div>
                )}
              </div>

              <div className="mt-6">
                <BirthdayInput id="dob" labelClassName={labelCls} month={guest.dobMonth} day={guest.dobDay}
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
        <section className={`${card} max-w-[46rem]`} aria-labelledby="step-heading">
          <h1 id="step-heading" ref={headingRef} tabIndex={-1} className={h1}>Review &amp; Confirm</h1>

          <div className="mt-6 divide-y divide-line border-y border-line">
            <SummaryBlock title="Your table" onEdit={() => setStep(1)}>
              <Row label="Date">{formatDate(date)}</Row>
              <Row label="Time">{formatTime(time)}</Row>
              <Row label="Party">{partyLabel}</Row>
            </SummaryBlock>
            <SummaryBlock title="Your details" onEdit={() => setStep(2)}>
              <Row label="Name">{guestName}</Row>
              <Row label="Phone">{normalizePhone(guest.phoneCountry, guest.phone)}</Row>
              <Row label="Email"><span className="[overflow-wrap:anywhere]">{guest.email.trim()}</span></Row>
              {occasionLabel && <Row label="Occasion">{occasionLabel}</Row>}
              {toBirthday(guest.dobMonth, guest.dobDay) && <Row label="Birthday">{formatBirthday(toBirthday(guest.dobMonth, guest.dobDay))}</Row>}
              {guest.specialRequests.trim() && <Row label="Requests">{guest.specialRequests.trim()}</Row>}
            </SummaryBlock>
          </div>

          <div className="mt-6 flex items-start gap-3 px-1">
            <input id="agree" type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-indigo-500" />
            <label htmlFor="agree" className="cursor-pointer text-[0.9375rem] leading-relaxed text-ink">
              I accept the{" "}
              <button type="button" onClick={() => setShowRules(true)} className="font-semibold text-indigo-500 underline underline-offset-4 hover:text-indigo-900">
                house rules & cancellation policy
              </button>.
            </label>
          </div>

          {submitError && <div role="alert" className="mt-6 rounded-input border border-red-200 bg-red-50 p-4 text-[0.9375rem] text-red-800 motion-safe:animate-fade-up">{submitError}</div>}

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
        <section className={`${cardCls} max-w-[34rem] text-center motion-safe:animate-fade-up`} aria-labelledby="step-heading">
          <ArchCheck />
          <h1 id="step-heading" ref={headingRef} tabIndex={-1} className={`${h1} mt-6`}>Your table is reserved.</h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
            We look forward to hosting you, {guest.firstName.trim()}. Your confirmation is being sent to{" "}
            <span className="font-medium text-ink [overflow-wrap:anywhere]">{guest.email.trim()}</span>.
          </p>

          <div className="mt-8 border-y border-line py-6">
            <p className="font-display text-2xl font-semibold leading-snug text-indigo-950">{formatDate(date)}</p>
            <p className="mt-1 text-[0.9375rem] text-ink">{formatTime(time)} · {partyLabel}</p>
            <p className="mt-4 text-sm text-muted">
              Booking reference{" "}
              <span className="ml-1 select-all whitespace-nowrap font-mono text-base font-semibold tracking-wide text-indigo-900">{result.reference}</span>
            </p>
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

      <HouseRulesSheet open={showRules} onClose={closeRules} />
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
    <div className="py-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-indigo-950">{title}</h2>
        <button type="button" onClick={onEdit} className={`${btnText} text-sm`} aria-label={`Edit ${title.toLowerCase()}`}>Edit</button>
      </div>
      <dl className="mt-2 space-y-2">{children}</dl>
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

function HouseRulesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const rules: [string, string][] = [
    ["Grace period", "Your table is held for 30 minutes past your booking time. After that it may be given to other guests."],
    ["Dress code", "Smart casual."],
    ["Cancellations", `Please call ${venueConfig.phone}.`],
    ["Outside food & drink", "Not permitted."],
    ["Children", "Welcome, and must be supervised at all times."],
    ["Large parties", `For 7 or more guests, call ${venueConfig.phone}.`],
  ];

  return (
    <Sheet open={open} onClose={onClose} labelledBy="rules-title" pageId={SITE_PAGE_ID} tone="porcelain"
      panelClassName="bg-porcelain text-ink" closeClassName="text-muted hover:bg-cream hover:text-ink">
      <div className="px-6 pb-8 pt-5 sm:px-8">
        <h2 id="rules-title" className="pr-12 font-display text-[1.75rem] font-semibold leading-tight text-indigo-950">House rules</h2>
        <dl className="mt-4 divide-y divide-line text-[0.9375rem] leading-relaxed">
          {rules.map(([t, d]) => (
            <div key={t} className="py-3">
              <dt className="font-semibold text-ink">{t}</dt>
              <dd className="text-muted">{d}</dd>
            </div>
          ))}
        </dl>
        <button type="button" onClick={onClose} className={`${btnPrimary} mt-5 w-full`}>Got it</button>
      </div>
    </Sheet>
  );
}
