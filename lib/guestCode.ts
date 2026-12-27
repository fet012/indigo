// lib/guestCode.ts — the Guest ID a walk-in says to claim a reward (shared by client and server):
// first name + last 4 digits of their phone number, e.g. "NGOZI-2222". Guests know both already.
// If another guest has that ID, more digits of the phone number are used ("NGOZI-12222").
// Stored without the dash ("NGOZI2222"). Assigning IDs is server-only: lib/guestCodeStore.ts.
const MAX_NAME = 20; // longer names are cut, both here and when staff type them in full
const MIN_DIGITS = 4;
const CODE_RE = /^([A-Z]+)(\d{4,})$/;

/** Plain capital letters: "Ṣadé" → "SADE". Hausa hooked letters have no accent to strip, so map them. */
const plain = (s: string) =>
  s.toUpperCase().replace(/Ɓ/g, "B").replace(/Ɗ/g, "D").replace(/Ƙ/g, "K").replace(/Ƴ/g, "Y").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Every ID this guest could have, simplest first: 4 phone digits, then 5, 6… */
export function guestCodeCandidates(firstName: string, phone: string): string[] {
  const first = plain(firstName).trim().split(/\s+/)[0] ?? "";
  const name = first.replace(/[^A-Z]/g, "").slice(0, MAX_NAME) || "GUEST";
  const digits = phone.replace(/\D/g, "");
  const codes: string[] = [];
  for (let n = MIN_DIGITS; n <= digits.length; n++) codes.push(name + digits.slice(-n));
  return codes;
}

/** "NGOZI2222" → "NGOZI-2222" */
export const formatGuestCode = (code: string) => code.replace(CODE_RE, "$1-$2");

/** True while the ID is just first name + last 4 digits, so it can be explained that way. */
export const isSimpleGuestCode = (code: string) => /^[A-Z]+-?\d{4}$/.test(code);

/** What staff typed ("ngozi 2222", "Ngozi-2222") as a stored ID, or null if it can't be one. */
export function parseGuestCode(input: string): string | null {
  const code = plain(input).replace(/[^A-Z0-9]/g, "");
  const match = code.length <= 60 ? CODE_RE.exec(code) : null;
  return match && match[1].slice(0, MAX_NAME) + match[2];
}
