// app/api/walkins/route.ts
// Public endpoint for the /welcome QR form. Never touches Booking or SlotUsage.
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import WalkIn from "@/models/WalkIn";
import Guest from "@/models/Guest";
import { walkInSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/phone";
import { getClientIp, isRateLimited } from "@/lib/rateLimit";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy";
import { welcomeRewardStatus } from "@/lib/rewards";

const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
// Generous on purpose: guests on the venue Wi-Fi share one public IP.
const RATE_LIMIT = { max: 30, windowSeconds: 10 * 60 };

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "BAD_REQUEST", message: "Invalid request." }, { status: 400 });
  }

  const parsed = walkInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: parsed.error.issues[0].message },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const phone = normalizePhone(data.phoneCountry, data.phone);
  if (!phone) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "Please enter a valid phone number." },
      { status: 400 }
    );
  }

  try {
    await dbConnect();

    if (await isRateLimited(`walkin:${getClientIp(req)}`, RATE_LIMIT.max, RATE_LIMIT.windowSeconds)) {
      return NextResponse.json(
        { code: "RATE_LIMITED", message: "Too many check-ins from this network. Please try again shortly." },
        { status: 429 }
      );
    }

    // Same phone + venue in the last 10 minutes = a resubmission, not a new visit.
    // Respond as success so the guest just sees the same thank-you screen again
    // (including the reward ticket if this check-in is what unlocked it).
    const recent = await WalkIn.exists({
      venue: data.venue,
      phone,
      createdAt: { $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
    });
    if (recent) {
      const existing: any = await Guest.findOne({ email: data.email }).select("welcomeRewardUnlockedAt rewardsClaimed").lean();
      const justUnlocked =
        welcomeRewardStatus(existing) === "unclaimed" &&
        Date.now() - new Date(existing.welcomeRewardUnlockedAt).getTime() < DUPLICATE_WINDOW_MS;
      return NextResponse.json({ success: true, duplicate: true, newGuest: justUnlocked });
    }

    const now = new Date();
    const { guest, isNew } = await upsertGuest(data.email, {
      firstName: data.firstName,
      lastName: data.lastName,
      phone,
      birthday: data.birthday,
      now,
    });

    await WalkIn.create({
      venue: data.venue,
      source: "walk-in",
      firstName: data.firstName,
      lastName: data.lastName,
      phone,
      phoneCountry: data.phoneCountry.toUpperCase(),
      email: data.email,
      birthday: data.birthday,
      consent: true,
      consentAt: now,
      privacyVersion: PRIVACY_POLICY_VERSION,
      guestId: guest?._id,
    });

    // New guest (email never seen before, from a walk-in or a reservation) = welcome reward unlocked.
    return NextResponse.json({ success: true, newGuest: isNew }, { status: 201 });
  } catch (err) {
    console.error("Walk-in capture failed:", err);
    return NextResponse.json(
      { code: "SERVER_ERROR", message: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

/**
 * Link the walk-in to the shared Guest record (same collection reservations use),
 * matched by email. Existing guests keep their name/phone from earlier bookings;
 * new guests are created from the walk-in details and unlock the welcome reward.
 * isNew comes from the upsert itself, so two simultaneous check-ins can't both unlock it.
 */
async function upsertGuest(
  email: string,
  info: { firstName: string; lastName: string; phone: string; birthday?: { month: number; day: number }; now: Date }
) {
  const run = () =>
    Guest.findOneAndUpdate(
      { email },
      {
        $set: { lastWalkInAt: info.now, ...(info.birthday && { birthday: info.birthday }) },
        $min: { firstWalkInAt: info.now }, // sets it if missing, never moves it later
        $setOnInsert: {
          firstName: info.firstName,
          lastName: info.lastName,
          phone: info.phone,
          welcomeRewardUnlockedAt: info.now,
        },
      },
      { upsert: true, new: true, includeResultMetadata: true }
    );
  let res;
  try {
    res = await run();
  } catch (err: any) {
    // Concurrent upserts on the unique email index: the second attempt finds the doc.
    if (err?.code !== 11000) throw err;
    res = await run();
  }
  return { guest: res.value, isNew: !res.lastErrorObject?.updatedExisting };
}
