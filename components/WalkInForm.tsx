"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import PhoneInput from "@/components/PhoneInput";
import BirthdayInput from "@/components/BirthdayInput";
import { isSimpleGuestCode } from "@/lib/guestCode";
import { toBirthday } from "@/lib/birthday";
import { forgetDevice, isKnownDevice, postReturningCheckIn, saveWalkinToken } from "@/lib/walkinDevice";
import { hoursSummary } from "@/lib/hours";
import { formatRewardDate, type WelcomeRewardStatus } from "@/lib/rewards";
import { DEFAULT_PHONE_COUNTRY, normalizePhone } from "@/lib/phone";
import { FAKE_EMAIL_MESSAGE, isFakeEmail } from "@/lib/fakeEmail";
import ArchCheck from "@/components/site/ArchCheck";
import { cardCls, headingCls, labelCls, fieldCls, btnPrimary, btnText, errorTextCls } from "@/lib/ui";

type Fields = {
  firstName: string;
  lastName: string;
  email: string;
  phoneCountry: string;
  phone: string;
  dobMonth: string;
  dobDay: string;
  consent: boolean;
};
type ErrorKey = "firstName" | "lastName" | "phone" | "email" | "consent";
const ERROR_ORDER: ErrorKey[] = ["firstName", "lastName", "phone", "email", "consent"];

const EMPTY: Fields = { firstName: "", lastName: "", email: "", phoneCountry: DEFAULT_PHONE_COUNTRY, phone: "", dobMonth: "", dobDay: "", consent: false };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f: Fields) {
  const e: Partial<Record<ErrorKey, string>> = {};
  if (!f.firstName.trim()) e.firstName = "Enter your first name.";
  if (!f.lastName.trim()) e.lastName = "Enter your last name.";
  if (!normalizePhone(f.phoneCountry, f.phone)) e.phone = "Enter a valid phone number, e.g. 0803 123 4567.";
  if (!EMAIL_RE.test(f.email.trim())) e.email = "Enter your full email address, including the @ part.";
  else if (isFakeEmail(f.email)) e.email = FAKE_EMAIL_MESSAGE.walkin;
  if (!f.consent) e.consent = "Please accept the privacy policy to continue.";
  return e;
}

type Done = {
  firstName: string;
  lastName: string;
  email: string;
  newGuest: boolean;
  guestCode: string; // only for a guest who just unlocked the reward
  reward: WelcomeRewardStatus;
  rewardValidUntil?: string; // with guestCode: the card's expiry date
  closed: boolean; // returning guest outside opening hours: the visit wasn't counted
  at: Date;
};

const card = `${cardCls} max-w-[34rem] motion-safe:animate-fade-up`;
const h1 = headingCls;

/** `open`: false outside opening hours, when a notice replaces the form (the API refuses it too). */
export default function WalkInForm({ venue, open }: { venue: "indigo"; open: boolean }) {
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  // "checking" until we know whether this phone has checked in before (avoids flashing the form).
  const [checking, setChecking] = useState(true);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);

  // Returning guest: this phone is remembered (lib/walkinDevice.ts), so no form.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!isKnownDevice()) { setChecking(false); return; }
    postReturningCheckIn(venue)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setDone({ firstName: data.firstName || "", lastName: "", email: "", newGuest: false, guestCode: "", reward: data.reward || "none", closed: !!data.closed, at: new Date() });
          requestAnimationFrame(() => doneRef.current?.focus());
        } else if (res.status === 401) {
          void forgetDevice(); // unknown device: fill in the form once more
        } else {
          setServerError(data.message || "We couldn't check you in automatically. Please use the form.");
        }
      })
      .catch(() => setServerError("We couldn't check you in automatically. Please use the form."))
      .finally(() => setChecking(false));
  }, [venue]);

  const errors = validate(fields);
  const err = (k: ErrorKey) => (showErrors ? errors[k] : undefined);
  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => setFields((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setShowErrors(true);
    setServerError("");
    const first = ERROR_ORDER.find((k) => errors[k]);
    if (first) { document.getElementById(first)?.focus(); return; }

    setSubmitting(true);
    try {
      const res = await fetch("/api/walkins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venue,
          firstName: fields.firstName,
          lastName: fields.lastName,
          email: fields.email,
          phoneCountry: fields.phoneCountry,
          phone: fields.phone,
          birthday: toBirthday(fields.dobMonth, fields.dobDay),
          consent: fields.consent,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setServerError(data.message || "Something went wrong. Please try again.");
        return;
      }
      if (data.deviceToken) saveWalkinToken(data.deviceToken);
      setDone({
        firstName: fields.firstName.trim(),
        lastName: fields.lastName.trim(),
        email: fields.email.trim(),
        newGuest: !!data.newGuest,
        guestCode: data.guestCode || "",
        rewardValidUntil: data.rewardValidUntil,
        reward: data.reward || "none",
        closed: false,
        at: new Date(),
      });
      requestAnimationFrame(() => doneRef.current?.focus());
    } catch {
      setServerError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // "Not you?" / "Check in another guest": forget this browser's guest and show the form.
  function reset() {
    void forgetDevice();
    setFields(EMPTY);
    setShowErrors(false);
    setServerError("");
    setDone(null);
  }

  // ---------- CHECKING SAVED TOKEN ----------
  if (checking) {
    return (
      <section className={`${card} text-center`} aria-live="polite">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-indigo-500/20 border-t-indigo-500" aria-hidden />
        <p className="mt-4 text-[0.9375rem] text-muted">Checking you in…</p>
      </section>
    );
  }

  // ---------- SUCCESS ----------
  if (done) {
    return (
      <section className={`${card} text-center`} aria-labelledby="done-heading">
        {done.newGuest ? (
          <>
            <h1 id="done-heading" ref={doneRef} tabIndex={-1} className={h1}>Thank you for visiting!</h1>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
              You&apos;ve unlocked a complimentary appetizer on your next visit.
            </p>
            {/* Source photo is only 236×295, so keep it small to stay sharp. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/appetizer.jpg"
              alt="A complimentary appetizer: toasted crostini with brie, cranberry and walnut"
              width={236}
              height={295}
              // Cut as an arch, like the niches behind the bar (and the links page cover).
              style={{ borderRadius: "50% 50% 14px 14px / 40% 40% 14px 14px" }}
              className="mx-auto mt-8 h-auto w-full max-w-[236px] object-cover"
            />
            <ClaimTicket name={`${done.firstName} ${done.lastName}`} guestCode={done.guestCode} issuedAt={done.at} validUntil={done.rewardValidUntil} />
            <p className="text-pretty mt-6 text-[0.9375rem] leading-relaxed text-ink">
              <span className="font-semibold">Give your Guest ID to your host on your next visit.</span> We&apos;re also emailing it to{" "}
              <span className="font-medium [overflow-wrap:anywhere]">{done.email}</span>. Take a screenshot in case the email doesn&apos;t arrive.
            </p>
          </>
        ) : (
          <>
            <ArchCheck />
            <h1 id="done-heading" ref={doneRef} tabIndex={-1} className={`${h1} mt-6`}>
              Welcome back{done.firstName ? `, ${done.firstName}` : ""}!
            </h1>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
              {done.closed ? "We're closed right now. Scan again when we're open and we'll check you in." : "We're glad to see you again."}{" "}
              {done.reward === "unclaimed"
                ? "Your complimentary appetizer is still waiting: just give your host your name and phone number."
                : done.reward === "expired"
                  ? "Your complimentary appetizer has expired."
                  : "You've claimed your free appetizer already."}
            </p>
          </>
        )}
        <div className="mt-8 flex flex-col gap-2">
          <Link href="/reservations" className={btnPrimary}>Reserve your next visit</Link>
          <button type="button" onClick={reset} className={`${btnText} justify-center`}>
            {done.newGuest ? "Check in another guest" : "Not you? Fill in the form again"}
          </button>
        </div>
      </section>
    );
  }

  // ---------- CLOSED ----------
  if (!open) {
    return (
      <section className={`${card} text-center`} aria-labelledby="closed-heading">
        <h1 id="closed-heading" className={h1}>We&apos;re closed right now</h1>
        <p className="text-balance mt-3 text-[0.9375rem] leading-relaxed text-muted">
          Check-in is open when we are: {hoursSummary()}. Scan the code again when you&apos;re here.
        </p>
        <Link href="/reservations" className={`${btnPrimary} mt-8 w-full`}>Reserve a table</Link>
      </section>
    );
  }

  // ---------- FORM ----------
  return (
    <section className={card} aria-labelledby="welcome-heading">
      <h1 id="welcome-heading" className={h1}>Welcome to Indigo</h1>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
        Check in so we can welcome you back, and share what&apos;s on at the rooftop.
      </p>

      {serverError && <div role="alert" className="mt-6 rounded-input border border-red-200 bg-red-50 p-4 text-[0.9375rem] text-red-800 motion-safe:animate-fade-up">{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate className="mt-8">
        <div className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
          <Field id="firstName" label="First name *" autoComplete="given-name" placeholder="First name"
            value={fields.firstName} onChange={(v) => set("firstName", v)} error={err("firstName")} />
          <Field id="lastName" label="Last name *" autoComplete="family-name" placeholder="Last name"
            value={fields.lastName} onChange={(v) => set("lastName", v)} error={err("lastName")} />

          <div className="sm:col-span-2">
            <label htmlFor="phone" className={labelCls}>Phone number *</label>
            <PhoneInput id="phone" country={fields.phoneCountry} phone={fields.phone}
              onCountryChange={(c) => set("phoneCountry", c)} onPhoneChange={(v) => set("phone", v)}
              invalid={!!err("phone")} describedBy={err("phone") ? "phone-err" : undefined} />
            {err("phone") && <p id="phone-err" className={errorTextCls}>{err("phone")}</p>}
          </div>

          <div className="sm:col-span-2">
            <Field id="email" label="Email address *" type="email" inputMode="email" autoComplete="email" placeholder="Enter your own email"
              value={fields.email} onChange={(v) => set("email", v)} error={err("email")} />
          </div>

          <div className="sm:col-span-2">
            <BirthdayInput id="dob" labelClassName={labelCls} label="Birthday (optional)"
              month={fields.dobMonth} day={fields.dobDay}
              onChange={(m, d) => setFields((f) => ({ ...f, dobMonth: m, dobDay: d }))}
              help="Day and month only. We may send you something special on your birthday." />
          </div>
        </div>

        <div className={`mt-6 flex items-start gap-3 rounded-input border p-4 transition-colors duration-150 ${err("consent") ? "border-red-600 bg-white" : fields.consent ? "border-indigo-500/50 bg-white" : "border-edge bg-white"}`}>
          <input id="consent" type="checkbox" checked={fields.consent} onChange={(e) => set("consent", e.target.checked)}
            aria-invalid={!!err("consent") || undefined} aria-describedby={err("consent") ? "consent-err" : undefined}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-indigo-500" />
          <label htmlFor="consent" className="cursor-pointer text-[0.9375rem] leading-relaxed text-ink">
            I agree to Indigo by Fortys keeping my details and contacting me about events and offers, as set out in the{" "}
            <Link href="/privacy" target="_blank" className="font-semibold text-indigo-500 underline underline-offset-4 hover:text-indigo-900">
              Privacy Policy
            </Link>. *
          </label>
        </div>
        {err("consent") && <p id="consent-err" className={errorTextCls}>{err("consent")}</p>}

        <button type="submit" disabled={submitting} aria-busy={submitting} className={`${btnPrimary} mt-8 w-full`}>
          {submitting ? "Checking you in…" : "Check In"}
        </button>
      </form>
    </section>
  );
}

function Field(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  placeholder?: string;
}) {
  const { id, label, value, onChange, error, ...rest } = props;
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error || undefined} aria-describedby={error ? `${id}-err` : undefined} className={fieldCls} {...rest} />
      {error && <p id={`${id}-err`} className={errorTextCls}>{error}</p>}
    </div>
  );
}

/** "Claim ticket" for the welcome reward: staff redeem it from the Walk-ins tab. */
function ClaimTicket({ name, guestCode, issuedAt, validUntil }: { name: string; guestCode: string; issuedAt: Date; validUntil?: string }) {
  return (
    <div className="relative mt-8 overflow-hidden rounded-[1.125rem] bg-night text-left text-plaster motion-safe:animate-paint-on motion-safe:[animation-delay:250ms]">
      <div className="px-6 pb-6 pt-6">
        <p className="font-display text-[1.875rem] font-semibold leading-[1.1]">Complimentary Appetizer</p>
        <p className="mt-2 text-sm text-vein">Indigo welcome reward. One per guest, valid on your next visit.</p>
        {guestCode && (
          <div className="mt-5">
            <p className="text-sm text-vein">Your Guest ID</p>
            {/* Long names get smaller type so the ID stays on one line. */}
            <p className={`mt-0.5 font-bold leading-tight tracking-[0.02em] text-brass-300 [overflow-wrap:anywhere] ${guestCode.length <= 10 ? "text-[1.75rem]" : guestCode.length <= 13 ? "text-[1.3125rem]" : "text-base"}`}>{guestCode}</p>
            {isSimpleGuestCode(guestCode) && <p className="mt-1 text-sm text-vein">Your first name and the last 4 digits of your phone number</p>}
          </div>
        )}
      </div>
      {/* Tear line, with the notches punched exactly on it. */}
      <div className="relative" aria-hidden>
        <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-porcelain" />
        <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-porcelain" />
        <div className="mx-6 border-t-2 border-dashed border-brass-300/45" />
      </div>
      <dl className="grid grid-cols-2 gap-4 px-6 pb-6 pt-5 text-[0.9375rem]">
        <div className={validUntil && "col-span-2"}>
          <dt className="text-sm text-vein">Guest</dt>
          <dd className="mt-0.5 font-medium">{name}</dd>
        </div>
        <div>
          <dt className="text-sm text-vein">Issued</dt>
          <dd className="mt-0.5 font-medium">{formatRewardDate(issuedAt)}</dd>
        </div>
        {validUntil && (
          <div>
            <dt className="text-sm text-vein">Expires</dt>
            <dd className="mt-0.5 font-medium">{formatRewardDate(validUntil)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
