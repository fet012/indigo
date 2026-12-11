"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import PhoneInput from "@/components/PhoneInput";
import BirthdayInput from "@/components/BirthdayInput";
import { toBirthday } from "@/lib/birthday";
import { DEFAULT_PHONE_COUNTRY, normalizePhone } from "@/lib/phone";
import { labelCls, fieldCls, btnPrimary, btnText, errorTextCls } from "@/lib/ui";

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
  if (!EMAIL_RE.test(f.email.trim())) e.email = "Enter a valid email address, e.g. name@example.com.";
  if (!f.consent) e.consent = "Please accept the privacy policy to continue.";
  return e;
}

const card = "w-full max-w-[34rem] rounded-[1.5rem] bg-porcelain p-6 shadow-[0_24px_80px_rgba(0,0,0,0.35)] sm:p-10 motion-safe:animate-fade-up";
const h1 = "font-display text-[2rem] font-semibold leading-tight text-indigo-950 outline-none md:text-[2.5rem]";

export default function WalkInForm({ venue }: { venue: "indigo" }) {
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [doneName, setDoneName] = useState<string | null>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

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
      setDoneName(fields.firstName.trim());
      requestAnimationFrame(() => doneRef.current?.focus());
    } catch {
      setServerError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setFields(EMPTY);
    setShowErrors(false);
    setServerError("");
    setDoneName(null);
  }

  // ---------- SUCCESS ----------
  if (doneName !== null) {
    return (
      <section className={`${card} text-center`} aria-labelledby="done-heading">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-500">
          <svg className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.25" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
        </div>
        <h1 id="done-heading" ref={doneRef} tabIndex={-1} className={`${h1} mt-6`}>
          Thank you for visiting{doneName ? `, ${doneName}` : ""}!
        </h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">Enjoy your evening above Lagos. We&apos;re glad you&apos;re here.</p>
        <div className="mt-8 flex flex-col gap-2">
          <Link href="/reservations" className={btnPrimary}>Reserve your next visit</Link>
          <button type="button" onClick={reset} className={`${btnText} justify-center`}>Check in another guest</button>
        </div>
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

      {serverError && <div role="alert" className="mt-6 rounded-input border border-red-200 bg-red-50 p-4 text-[0.9375rem] text-red-800">{serverError}</div>}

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
            <Field id="email" label="Email address *" type="email" inputMode="email" autoComplete="email" placeholder="name@example.com"
              value={fields.email} onChange={(v) => set("email", v)} error={err("email")} />
          </div>

          <div className="sm:col-span-2">
            <BirthdayInput id="dob" labelClassName={labelCls} label="Birthday (optional)"
              month={fields.dobMonth} day={fields.dobDay}
              onChange={(m, d) => setFields((f) => ({ ...f, dobMonth: m, dobDay: d }))}
              help="Day and month only. We may send you something special on your birthday." />
          </div>
        </div>

        <div className={`mt-6 flex items-start gap-3 rounded-input border bg-cream p-4 ${err("consent") ? "border-red-600" : "border-line"}`}>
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
