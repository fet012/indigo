"use client";
// Country-code dropdown (flag + dial code, Nigeria by default) joined to a phone input.
// Uses a native <select> under a styled label: on phones that opens the OS picker,
// which is the most usable list for ~240 countries.
import { useMemo } from "react";
import { countryOptions, dialCode, flagEmoji, isSupportedCountry } from "@/lib/phone";

type Props = {
  country: string;
  phone: string;
  onCountryChange: (code: string) => void;
  onPhoneChange: (value: string) => void;
  invalid?: boolean;
  id?: string;
};

export default function PhoneInput({ country, phone, onCountryChange, onPhoneChange, invalid, id }: Props) {
  const options = useMemo(() => countryOptions(), []);
  const dial = isSupportedCountry(country) ? dialCode(country) : "";

  return (
    <div className="flex">
      <div className="relative shrink-0 rounded-l-input focus-within:ring-2 focus-within:ring-indigo-500">
        <div
          aria-hidden
          className={`flex h-full min-h-[52px] items-center gap-1.5 rounded-l-input border border-r-0 bg-gray-50 pl-3 pr-2 text-sm font-medium text-ink ${invalid ? "border-red-400" : "border-line"}`}
        >
          <span className="text-xl leading-none">{flagEmoji(country)}</span>
          <span>{dial}</span>
          <svg className="h-4 w-4 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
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
        className={`min-h-[52px] w-full min-w-0 rounded-r-input border bg-white p-3 outline-none focus:ring-2 focus:ring-indigo-500 ${invalid ? "border-red-400" : "border-line"}`}
      />
    </div>
  );
}
