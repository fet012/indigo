// lib/guestSearch.ts — matching rules for the dashboard search bar, shared by the server
// (all guests) and the browser (reservations already loaded, so those appear instantly).
export type GuestSuggestion = {
  guestId: string;
  name: string;
  phone: string;
  email: string;
  /** Next active reservation from today on, else the latest one. Missing = has only walked in. */
  booking?: { date: string; time: string; partySize: number; status: string; reference: string };
  visits: number; // QR check-ins
};

export const MIN_SEARCH = 2;
export const MAX_SUGGESTIONS = 8;

const strip = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Typing "sade" must find "Ṣadé": each plain letter also matches its accented forms.
const ACCENTS: Record<string, string> = {
  a: "aàáâãäåāă", e: "eèéêëēẹẻẽếề", i: "iìíîïīịỉĩ", o: "oòóôõöōọỏốồớờ", u: "uùúûüūụủũ",
  n: "nñńǹṅ", s: "sṣśš", c: "cçćč", g: "gğǵ", y: "yýÿỳƴ", b: "bɓ", d: "dɗḍ", k: "kƙ", z: "zžźż",
};
// Accents stored as separate characters. The real characters, not \u escapes: MongoDB can't read those.
const COMBINING = "[\u0300-\u036f]*";
const fold = (word: string) =>
  Array.from(strip(word).toLowerCase(), (ch) => (ACCENTS[ch] ? `[${ACCENTS[ch]}${ACCENTS[ch].toUpperCase()}]` : escapeRegex(ch)) + COMBINING).join("");

/** What was typed, as patterns. Every word must be in the first or last name, in any order. */
export function searchPatterns(input: string) {
  const q = input.trim().slice(0, 100);
  const words = q.split(/\s+/).filter(Boolean).slice(0, 5);
  const digits = /^[\d\s()+-]+$/.test(q) ? q.replace(/\D/g, "").replace(/^0+/, "") : "";
  const compact = strip(q).toUpperCase().replace(/[^A-Z0-9]/g, "");
  return {
    // One or two letters: only the start of a name, or nearly everyone would match.
    words: words.map((w) => new RegExp((w.length < 3 ? "(^|[\\s'-])" : "") + fold(w), "i")),
    wordStarts: words.map((w) => new RegExp("(^|[\\s'-])" + fold(w), "i")),
    email: q.length >= 3 && !/\s/.test(q) ? new RegExp(escapeRegex(q), "i") : null,
    phone: digits.length >= 3 ? new RegExp(digits) : null,
    reference: q.length >= 3 && (/^ind/i.test(q) || /\d/.test(q)) ? new RegExp(escapeRegex(q), "i") : null,
    guestCode: /^[A-Z]{2,}\d+$/.test(compact) ? new RegExp(`^${compact}`) : null, // "ngozi 33" → NGOZI3333
  };
}

type Searchable = { firstName: string; lastName: string; phone: string; email: string; reference: string };

/** The same rules for one reservation that is already in the browser. */
export function matchesSearch(p: ReturnType<typeof searchPatterns>, b: Searchable) {
  return (
    (p.words.length > 0 && p.words.every((w) => w.test(b.firstName) || w.test(b.lastName))) ||
    !!p.email?.test(b.email) ||
    !!p.phone?.test(b.phone) ||
    !!p.reference?.test(b.reference)
  );
}
