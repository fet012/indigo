// app/api/cron/birthdays/route.ts
// GET /api/cron/birthdays — emails "happy birthday" with a complimentary dessert. Run it once a
// day from a cPanel cron job, e.g. at 09:00 Lagos time:
//   curl -s -H "Authorization: Bearer $CRON_SECRET" https://indigobyfortys.com/api/cron/birthdays
// (or ?key=<CRON_SECRET> if the cron can't send headers).
//
// Rules:
//   - Guests with a birthday (Guest.birthday, from bookings and walk-ins) who haven't unsubscribed.
//   - One reward per guest per year (Guest.birthdayReward.year), and per phone number per year.
//   - Valid on the birthday and the BIRTHDAY_REWARD_DAYS days after it; staff redeem it in the dashboard.
//   - 29 February birthdays are celebrated on 28 February in non-leap years.
//   - Only on the birthday itself: CATCH_UP_DAYS is 0 because guests whose birthday had passed got the
//     email when the cron was first switched on. Running the cron several times a day is safe (each guest
//     is emailed only once per year) and covers a missed or failed run.
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Guest from "@/models/Guest";
import { sendBirthdayEmail } from "@/lib/email";
import { cronAuthError } from "@/lib/cron";
import { ensureGuestCode } from "@/lib/guestCodeStore";
import { BIRTHDAY_REWARD_DAYS } from "@/lib/rewards";

export const dynamic = "force-dynamic";

const LAGOS_OFFSET_MS = 60 * 60 * 1000; // WAT, UTC+1, no DST
const DAY_MS = 24 * 60 * 60 * 1000;
const CATCH_UP_DAYS = 0; // days after the birthday that still get the email

const isLeapYear = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export async function GET(req: Request) {
  const authError = cronAuthError(req);
  if (authError) return authError;

  await dbConnect();
  const now = new Date();
  // Today's date in Lagos, as a UTC-midnight Date so getUTC* gives the Lagos calendar day.
  const lagosToday = new Date(new Date(now.getTime() + LAGOS_OFFSET_MS).toISOString().slice(0, 10) + "T00:00:00Z");

  let checked = 0;
  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (let k = 0; k <= CATCH_UP_DAYS; k++) {
    const day = new Date(lagosToday.getTime() - k * DAY_MS);
    const year = day.getUTCFullYear();
    const month = day.getUTCMonth() + 1;
    const date = day.getUTCDate();

    const birthdays = [{ "birthday.month": month, "birthday.day": date }];
    if (month === 2 && date === 28 && !isLeapYear(year)) birthdays.push({ "birthday.month": 2, "birthday.day": 29 });

    // Last moment to redeem: end of (birthday + BIRTHDAY_REWARD_DAYS), Lagos time.
    const validUntil = new Date(day.getTime() + (BIRTHDAY_REWARD_DAYS + 1) * DAY_MS - LAGOS_OFFSET_MS - 1);

    const guests: any[] = await Guest.find({
      $or: birthdays,
      emailOptOut: { $ne: true },
      "birthdayReward.year": { $ne: year },
    })
      .select("email firstName lastName phone guestCode")
      .lean();
    checked += guests.length;

    for (const g of guests) {
      if (!g.email) continue;
      // One birthday dessert per phone number per year (several emails, one person).
      if (g.phone && (await Guest.exists({ _id: { $ne: g._id }, phone: g.phone, "birthdayReward.year": year }))) {
        skipped++;
        continue;
      }
      const guestCode = await ensureGuestCode(g); // quoted to claim the dessert
      // Claim before sending so overlapping runs can't both email the same guest.
      const before: any = await Guest.findOneAndUpdate(
        { _id: g._id, "birthdayReward.year": { $ne: year } },
        { $set: { birthdayReward: { year, issuedAt: now, validUntil } } },
        { new: false, projection: { birthdayReward: 1 } }
      ).lean();
      if (!before) continue;

      if (await sendBirthdayEmail({ ...g, guestCode }, validUntil)) {
        sent++;
      } else {
        failed++;
        // Put back last year's reward so the next run retries.
        await Guest.updateOne(
          { _id: g._id },
          before.birthdayReward ? { $set: { birthdayReward: before.birthdayReward } } : { $unset: { birthdayReward: 1 } }
        );
      }
    }
  }

  return NextResponse.json({ checked, sent, failed, skipped });
}
