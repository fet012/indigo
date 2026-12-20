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
