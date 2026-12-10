"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import PhoneInput from "@/components/PhoneInput";
import { DEFAULT_PHONE_COUNTRY, normalizePhone } from "@/lib/phone";

type Fields = {
  firstName: string;
  lastName: string;
  email: string;
  phoneCountry: string;
  phone: string;
  consent: boolean;
};

const EMPTY: Fields = {
  firstName: "",
  lastName: "",
  email: "",
  phoneCountry: DEFAULT_PHONE_COUNTRY,
  phone: "",
  consent: false,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f: Fields) {
  const errors: Partial<Record<keyof Fields, string>> = {};
  if (!f.firstName.trim()) errors.firstName = "Please enter your first name";
  if (!f.lastName.trim()) errors.lastName = "Please enter your last name";
  if (!EMAIL_RE.test(f.email.trim())) errors.email = "Please enter a valid email address";
  if (!normalizePhone(f.phoneCountry, f.phone)) errors.phone = "Please enter a valid phone number";
  if (!f.consent) errors.consent = "Please accept the privacy policy to continue";
  return errors;
}

const IconUser = () => <svg className="w-5 h-5 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>;
const IconMail = () => <svg className="w-5 h-5 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>;

export default function WalkInForm({ venue }: { venue: "indigo" }) {
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [doneName, setDoneName] = useState<string | null>(null);

  const errors = validate(fields);
  const err = (k: keyof Fields) => (showErrors ? errors[k] : undefined);
  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => setFields((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setShowErrors(true);
    setServerError("");
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/walkins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, venue }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setServerError(data.message || "Something went wrong. Please try again.");
        return;
      }
      setDoneName(fields.firstName.trim());
    } catch {
      setServerError("Network error. Please check your connection and try again.");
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

  const inputCls = (invalid?: string) =>
    `w-full min-h-[52px] border rounded-input py-3 pl-10 pr-3 bg-white outline-none focus:ring-2 focus:ring-indigo-500 ${invalid ? "border-red-400" : "border-line"}`;

  // --- SUCCESS ---
  if (doneName !== null) {
    return (
      <div className="bg-surface rounded-card shadow-soft w-full max-w-md p-8 md:p-10 text-center animate-in zoom-in-95 duration-500">
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">✓</div>
        <p className="font-script text-4xl text-orchid-600 mb-1">Enjoy</p>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-indigo-950 mb-3">
          Thank you for visiting{doneName ? `, ${doneName}` : ""}!
        </h1>
        <p className="text-muted mb-8">Enjoy your evening above Lagos. We&apos;re delighted to have you at Indigo.</p>
        <div className="flex flex-col gap-3">
          <Link href="/" className="bg-indigo-500 text-white px-6 py-4 rounded-input font-medium hover:bg-indigo-900 transition-colors">
            Reserve your next visit
          </Link>
          <button onClick={reset} className="text-indigo-500 text-sm font-medium hover:underline py-3">
            Check in another guest
          </button>
        </div>
      </div>
    );
  }

  // --- FORM ---
  return (
    <div className="bg-surface rounded-card shadow-soft w-full max-w-md overflow-hidden">
      <div className="relative h-36 w-full">
        <Image src="/images/venue-1.jpg" alt="Indigo rooftop" fill priority className="object-cover" sizes="(max-width: 768px) 100vw, 448px" />
        <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/80 to-transparent" />
        <div className="absolute bottom-3 left-6 right-6 flex items-end justify-between">
          <p className="font-script text-4xl text-white leading-none">Welcome</p>
          <div className="relative w-14 h-14 rounded-full overflow-hidden ring-2 ring-white/70 bg-white">
            <Image src="/images/logo.jpg" alt="Indigo by Fortys" fill className="object-cover" sizes="56px" />
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="p-6 md:p-8">
        <h1 className="font-display text-3xl font-semibold text-indigo-950 mb-1">Welcome to Indigo</h1>
        <p className="text-sm text-muted mb-6">Leave your details so we can welcome you back and share what&apos;s on at the rooftop.</p>

        {serverError && <div role="alert" className="bg-red-50 text-red-600 p-3 rounded-input mb-4 text-sm">{serverError}</div>}

        <div className="space-y-4">
          <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-4">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-muted mb-1">First Name *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><IconUser /></div>
                <input id="firstName" autoComplete="given-name" placeholder="First Name" value={fields.firstName} onChange={(e) => set("firstName", e.target.value)} aria-invalid={!!err("firstName") || undefined} className={inputCls(err("firstName"))} />
              </div>
              {err("firstName") && <p className="text-xs text-red-600 mt-1">{err("firstName")}</p>}
            </div>
            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-muted mb-1">Last Name *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><IconUser /></div>
                <input id="lastName" autoComplete="family-name" placeholder="Last Name" value={fields.lastName} onChange={(e) => set("lastName", e.target.value)} aria-invalid={!!err("lastName") || undefined} className={inputCls(err("lastName"))} />
              </div>
              {err("lastName") && <p className="text-xs text-red-600 mt-1">{err("lastName")}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-muted mb-1">Phone Number *</label>
            <PhoneInput
              id="phone"
              country={fields.phoneCountry}
              phone={fields.phone}
              onCountryChange={(c) => set("phoneCountry", c)}
              onPhoneChange={(v) => set("phone", v)}
              invalid={!!err("phone")}
            />
            {err("phone") && <p className="text-xs text-red-600 mt-1">{err("phone")}</p>}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-muted mb-1">Email Address *</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><IconMail /></div>
              <input id="email" type="email" inputMode="email" autoComplete="email" placeholder="Email Address" value={fields.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!err("email") || undefined} className={inputCls(err("email"))} />
            </div>
            {err("email") && <p className="text-xs text-red-600 mt-1">{err("email")}</p>}
          </div>

          <label className={`flex items-start gap-3 cursor-pointer bg-indigo-50/50 p-4 rounded-input border ${err("consent") ? "border-red-400" : "border-indigo-100"}`}>
            <input type="checkbox" checked={fields.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-0.5 w-5 h-5 shrink-0 accent-indigo-500" />
            <span className="text-sm text-muted">
              I agree to Indigo by Fortys storing my details and contacting me about events and offers, as described in the{" "}
              <Link href="/privacy" target="_blank" className="text-indigo-500 font-semibold hover:underline">Privacy Policy</Link>. *
            </span>
          </label>
          {err("consent") && <p className="text-xs text-red-600 -mt-2">{err("consent")}</p>}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-6 w-full min-h-[56px] bg-indigo-500 text-white rounded-input font-medium text-base hover:bg-indigo-900 disabled:opacity-60 transition-colors shadow-soft"
        >
          {submitting ? "Checking you in..." : "Check In"}
        </button>
      </form>
    </div>
  );
}
