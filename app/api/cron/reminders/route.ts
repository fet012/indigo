// app/api/cron/reminders/route.ts
// GET /api/cron/reminders — sends the 2-hour reminder email. Hit it from a cPanel cron job:
//   curl -s -H "Authorization: Bearer $CRON_SECRET" https://indigobyfortys.com/api/cron/reminders
// (or ?key=<CRON_SECRET> if the cron can't send headers).
//
// Each run emails every confirmed booking that starts within the next 2 hours and hasn't
// been reminded yet. Bookings start on the half hour, so this catches all of them:
// run every 15 minutes for reminders close to 2 hours before, or hourly for 1–2 hours before.
import { NextResponse } from "next/server";
import crypto from "crypto";
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import "@/models/Guest"; // registers the model for populate()
import { sendReminderEmail } from "@/lib/email";
import { eventFor } from "@/lib/hours";

export const dynamic = "force-dynamic";

const LAGOS_OFFSET_MS = 60 * 60 * 1000; // WAT, UTC+1, no DST
const REMIND_BEFORE_MS = 2 * 60 * 60 * 1000;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? new URL(req.url).searchParams.get("key") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Booking start as a real instant: date + time are Lagos local time. */
const startsAt = (date: string, time: string) => Date.parse(`${date}T${time}:00+01:00`);

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ message: "CRON_SECRET is not configured." }, { status: 503 });
  }
  if (!authorized(req)) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const now = Date.now();
  const today = new Date(now + LAGOS_OFFSET_MS).toISOString().slice(0, 10);
  const tomorrow = new Date(now + LAGOS_OFFSET_MS + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const candidates: any[] = await Booking.find({
    status: "confirmed",
    reminderSent: { $ne: true },
    date: { $in: [today, tomorrow] },
  })
    .populate("guestId", "firstName email")
    .lean();

  const due = candidates.filter((b) => {
    const start = startsAt(b.date, b.time);
    return start > now && start - now <= REMIND_BEFORE_MS;
  });

  let sent = 0;
  let failed = 0;
  for (const b of due) {
    if (!b.guestId?.email) continue;
    // Claim the booking first so two overlapping cron runs can't both email it.
    const claimed = await Booking.findOneAndUpdate(
      { _id: b._id, reminderSent: { $ne: true } },
      { $set: { reminderSent: true, reminderSentAt: new Date() } }
    );
    if (!claimed) continue;

    const ok = await sendReminderEmail(b, b.guestId, eventFor(b.date));
    if (ok) {
      sent++;
      await Booking.updateOne({ _id: b._id }, { $push: { events: { at: new Date(), by: "system", action: "reminder email sent" } } });
    } else {
      failed++;
      // Release the claim so the next run retries (while the booking is still upcoming).
      await Booking.updateOne({ _id: b._id }, { $set: { reminderSent: false }, $unset: { reminderSentAt: 1 } });
    }
  }

  return NextResponse.json({ checked: candidates.length, due: due.length, sent, failed });
}
