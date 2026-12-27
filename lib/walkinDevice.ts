// lib/walkinDevice.ts — how a guest's phone is remembered between check-ins (shared names + browser helpers).
// The server sets two cookies (lib/walkinCookies.ts) that last 400 days, renewed on every check-in:
//   indigo_walkin        the check-in token. HttpOnly: page scripts can't read it.
//   indigo_walkin_known  "1", readable, only says that the other one exists.
// Cookies rather than localStorage because Safari clears localStorage after about 7 days without a visit.
// Phones that checked in before the cookies existed still have the token in localStorage: it is sent
// once, and that check-in sets the cookies.
export const WALKIN_COOKIE = "indigo_walkin";
export const WALKIN_KNOWN_COOKIE = "indigo_walkin_known";
const TOKEN_KEY = "indigo_walkin_token";
const NIGHT_KEY = "indigo_walkin_night"; // { night: "YYYY-MM-DD", firstName }: already checked in, don't ask again

type Night = { night: string; firstName: string };

const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
const drop = (k: string) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

export const readWalkinToken = () => get(TOKEN_KEY);

/** True if this phone has checked in before. */
export const isKnownDevice = () => !!readWalkinToken() || document.cookie.split("; ").includes(`${WALKIN_KNOWN_COOKIE}=1`);

export function saveWalkinToken(token: string) {
  set(TOKEN_KEY, token);
  drop(NIGHT_KEY); // may be a different guest from the one remembered for tonight
}

/** "Not you?": forget the guest on this phone, including the cookies only the server can clear. */
export async function forgetDevice() {
  drop(TOKEN_KEY);
  drop(NIGHT_KEY);
  // Gone at once, so the form opened right after this doesn't check the same guest in again.
  document.cookie = `${WALKIN_KNOWN_COOKIE}=; path=/; max-age=0`;
  await fetch("/api/walkins", { method: "DELETE", keepalive: true }).catch(() => {});
}

export function readNight(): Night | null {
  try {
    const n = JSON.parse(get(NIGHT_KEY) ?? "null");
    return typeof n?.night === "string" && typeof n?.firstName === "string" ? n : null;
  } catch {
    return null;
  }
}
export const saveNight = (n: Night) => set(NIGHT_KEY, JSON.stringify(n));

/** Returning check-in: the server identifies the guest from the cookie (or the older saved token). */
export function postReturningCheckIn(venue: "indigo") {
  const token = readWalkinToken();
  return fetch("/api/walkins", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ venue, returning: true, ...(token && { token }) }),
    cache: "no-store",
  });
}
