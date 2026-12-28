// lib/hours.ts
// Opening-hours helpers driven by venueConfig.hours. Pure functions: safe to import
// from client components and API routes alike.
import { venueConfig } from "./venue.config";

const DAY_KEYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const toTime = (mins: number) =>
  `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

/** Opening hours for an ISO date (YYYY-MM-DD), or null if closed that day. */
export function hoursFor(isoDate: string) {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  if (Number.isNaN(day)) return null;
  return venueConfig.hours[DAY_KEYS[day]] ?? null;
}

export const isClosedDay = (isoDate: string) => !hoursFor(isoDate);

/** Every bookable start time on a date: from opening until the last seating (close − duration). */
export function slotTimesFor(isoDate: string): string[] {
  const hours = hoursFor(isoDate);
  if (!hours) return [];
  const { durationMinutes, slotIntervalMinutes } = venueConfig.booking;
  const lastSeating = toMinutes(hours.close) - durationMinutes;
  const times: string[] = [];
  for (let t = toMinutes(hours.open); t <= lastSeating; t += slotIntervalMinutes) times.push(toTime(t));
  return times;
}

/** Tonight's event for a date, if one is configured in venueConfig.events. */
export function eventFor(isoDate: string): string | undefined {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return venueConfig.events.byDate[isoDate] || venueConfig.events.byWeekday[DAY_KEYS[day]] || undefined;
}

export const isBookableTime = (isoDate: string, time: string) => slotTimesFor(isoDate).includes(time);

// ---------- booking window (Lagos time: UTC+1, no DST) ----------
const LAGOS_OFFSET_MS = 60 * 60 * 1000;

/** Today's date in Lagos as YYYY-MM-DD. */
export const lagosTodayIso = (nowMs = Date.now()) => new Date(nowMs + LAGOS_OFFSET_MS).toISOString().slice(0, 10);

/**
 * Tonight, if the venue is open right now, else null. Used to count walk-in visits once per night.
 * `since` is the start of that calendar day in Lagos. Assumes closing at midnight or earlier.
 */
export function openNight(nowMs = Date.now()): { night: string; since: Date } | null {
  const night = lagosTodayIso(nowMs);
  const hours = hoursFor(night);
  const now = new Date(nowMs + LAGOS_OFFSET_MS);
  const mins = now.getUTCHours() * 60 + now.getUTCMinutes();
  if (!hours || mins < toMinutes(hours.open) || mins >= toMinutes(hours.close)) return null;
  return { night, since: startOfLagosDay(nowMs) };
}

/** Midnight at the start of the current day in Lagos. */
export const startOfLagosDay = (nowMs = Date.now()) => new Date(`${lagosTodayIso(nowMs)}T00:00:00+01:00`);

const addDaysIso = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Online guests may book from today up to maxWindowDays ahead, and today only with minNoticeHours' notice. */
export function isWithinBookingWindow(isoDate: string, time: string, nowMs = Date.now()) {
  const today = lagosTodayIso(nowMs);
  if (isoDate < today || isoDate > addDaysIso(today, venueConfig.booking.maxWindowDays)) return false;
  if (isoDate === today) {
    const now = new Date(nowMs + LAGOS_OFFSET_MS);
    const earliest = now.getUTCHours() * 60 + now.getUTCMinutes() + venueConfig.booking.minNoticeHours * 60;
    if (toMinutes(time) < earliest) return false;
  }
  return true;
}

const WEEK = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

/** Opening hours in words, e.g. "Tue–Sun, 4pm to midnight". Days with the same hours in a row are joined. */
export function hoursSummary(): string {
  const clock = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    if (h % 24 === 0 && !m) return "midnight";
    return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h % 24 < 12 ? "am" : "pm"}`;
  };
  const runs: { from: string; to: string; hours: string }[] = [];
  let joined = false;
  for (const day of WEEK) {
    const h = venueConfig.hours[day];
    if (!h) { joined = false; continue; }
    const name = day[0].toUpperCase() + day.slice(1, 3);
    const hours = `${clock(h.open)} to ${clock(h.close)}`;
    const last = runs[runs.length - 1];
    if (joined && last.hours === hours) last.to = name;
    else runs.push({ from: name, to: name, hours });
    joined = true;
  }
  return runs.map((r) => `${r.from === r.to ? r.from : `${r.from}–${r.to}`}, ${r.hours}`).join("; ");
}
