// lib/phone.ts
// Shared by the welcome form (client) and the walk-ins API (server) so both validate
// phone numbers identically. Numbers are stored in E.164 (+2349024590000) so the same
// number typed as "0902 459 0000" or "+234 902 459 0000" is recognised as one guest.
import {
  parsePhoneNumberFromString,
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from "libphonenumber-js";

export const DEFAULT_PHONE_COUNTRY: CountryCode = "NG";

export function isSupportedCountry(code: string): code is CountryCode {
  return (getCountries() as string[]).includes(code);
}

/** Returns the E.164 number, or null if it isn't a valid number for that country. */
export function normalizePhone(country: string, input: string): string | null {
  if (!isSupportedCountry(country)) return null;
  const parsed = parsePhoneNumberFromString(input.trim(), country);
  if (!parsed || !parsed.isValid()) return null;
  return parsed.number;
}

export function flagEmoji(code: string): string {
  return code
    .toUpperCase()
    .replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
}

export function dialCode(code: CountryCode): string {
  return `+${getCountryCallingCode(code)}`;
}

export type CountryOption = { code: CountryCode; name: string; dial: string; flag: string };

let cached: CountryOption[] | null = null;

/** Nigeria first, then every other country alphabetically. */
export function countryOptions(): CountryOption[] {
  if (cached) return cached;
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  const all = getCountries().map((code) => ({
    code,
    name: names.of(code) ?? code,
    dial: dialCode(code),
    flag: flagEmoji(code),
  }));
  all.sort((a, b) => a.name.localeCompare(b.name));
  const ng = all.findIndex((c) => c.code === DEFAULT_PHONE_COUNTRY);
  if (ng > 0) all.unshift(...all.splice(ng, 1));
  cached = all;
  return all;
}
