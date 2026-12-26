"use client";
// Country-code dropdown (flag + dial code, Nigeria by default) joined to a phone input.
// A native <select> sits invisibly over the styled flag/code button: on phones it opens
// the OS picker, which is the most usable list for ~240 countries.
import { useMemo } from "react";
import { countryOptions, dialCode, flagEmoji, isSupportedCountry } from "@/lib/phone";

type Props = {
  country: string;
  phone: string;
  onCountryChange: (code: string) => void;
  onPhoneChange: (value: string) => void;
  invalid?: boolean;
  id?: string;
  describedBy?: string;
  /** "cream" = the original look, used by /reservations */
  tone?: "white" | "cream";
};

export default function PhoneInput({ country, phone, onCountryChange, onPhoneChange, invalid, id, describedBy, tone = "white" }: Props) {
  const options = useMemo(() => countryOptions(), []);
  const dial = isSupportedCountry(country) ? dialCode(country) : "";
  const border = invalid ? "border-red-600" : tone === "cream" ? "border-line" : "border-edge";
  const surface = tone === "cream" ? "bg-cream" : "bg-white hover:border-muted/60";

  return (
    <div className="flex gap-2">
      <div className="relative shrink-0 rounded-input focus-within:ring-2 focus-within:ring-indigo-500/20">
        <div
          aria-hidden
          className={`flex h-full min-h-[52px] items-center gap-1.5 rounded-input border pl-3 pr-2.5 text-base text-ink ${tone === "cream" ? "bg-cream" : "bg-white"} ${border}`}
        >
          <span className="text-lg leading-none">{flagEmoji(country)}</span>
          <span className="tabular-nums">{dial}</span>
          <svg className="h-4 w-4 text-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        <select
          aria-label="Country code"
          value={country}
          onChange={(e) => onCountryChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        >
          {options.map((o) => (
            <option key={o.code} value={o.code} suppressHydrationWarning>
              {o.flag} {o.name} ({o.dial})
            </option>
          ))}
        </select>
      </div>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder={country === "NG" ? "0800 000 0000" : "Phone number"}
        value={phone}
        onChange={(e) => onPhoneChange(e.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={`block min-h-[52px] w-full min-w-0 rounded-input border px-4 text-base text-ink placeholder:text-muted outline-none transition-colors duration-150 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 ${surface} ${border}`}
      />
    </div>
  );
}
