// lib/calendar.ts
// "Add to Calendar" link for the booking confirmation screen. Most guests don't know what to do
// with a downloaded .ics file, so we send each device to a calendar it opens directly:
//   - iPhone / iPad / Mac: the .ics route served inline, which Safari opens straight into the
//     Calendar app's "Add Event" sheet.
//   - Everything else (Android, Windows…): Google Calendar's "new event" page, which opens the
//     Google Calendar app on Android when it's installed.
import { venueConfig } from "./venue.config";

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" + "HH:MM" (+ minutes) → "YYYYMMDDTHHMMSS" in Lagos local time (crosses midnight correctly). */
function localStamp(date: string, time: string, addMinutes = 0): string {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d, h, mi + addMinutes));
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}00`;
}

export function googleCalendarUrl(b: { date: string; time: string; reference: string; partySize: number }): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Dinner at ${venueConfig.name}`,
    dates: `${localStamp(b.date, b.time)}/${localStamp(b.date, b.time, venueConfig.booking.durationMinutes)}`,
    ctz: "Africa/Lagos",
    details: `Booking ${b.reference} · ${b.partySize} ${b.partySize === 1 ? "guest" : "guests"}`,
    location: venueConfig.address,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** True on iPhone, iPad (incl. iPadOS reporting as Mac) and Mac: devices whose Safari opens .ics in Calendar. */
export function isAppleDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
}

export function addToCalendarHref(b: { date: string; time: string; reference: string; partySize: number; manageToken: string }): string {
  return isAppleDevice() ? `/api/bookings/${b.manageToken}/ics` : googleCalendarUrl(b);
}
