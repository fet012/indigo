// app/api/walkins/route.ts
// Public endpoint for the /welcome QR page. Never touches Booking. Two kinds of POST:
//   - Form check-in: { venue, firstName, lastName, email, phoneCountry, phone, birthday?, consent }
//     Logs a visit and returns a `deviceToken` that the page saves in the browser.
//   - Returning device: { venue, token }. No form fields: the saved token identifies the guest,
//     and a new visit is logged for them.
// Either way a visit = one WalkIn document + one Guest.visitHistory entry + Guest.visitCount + 1.
import { NextResponse } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/db";
import WalkIn from "@/models/WalkIn";
import Guest from "@/models/Guest";
import { walkInSchema, walkInTokenSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/phone";
import { isIpRateLimited, tooManyRequests } from "@/lib/rateLimit";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy";
import { welcomeRewardStatus } from "@/lib/rewards";
import { sendWelcomeRewardEmail } from "@/lib/email";
import { generateDeviceToken, hashToken } from "@/lib/tokens";

const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
// Generous on purpose: guests on the venue Wi-Fi share one public IP.
const RATE_LIMIT = { max: 30, windowSeconds: 10 * 60 };

const serverError = () =>
  NextResponse.json({ code: "SERVER_ERROR", message: "Something went wrong. Please try again." }, { status: 500 });

export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "BAD_REQUEST", message: "Invalid request." }, { status: 400 });
  }

  try {
    await dbConnect();
    if (await isIpRateLimited(req, "walkin", RATE_LIMIT.max, RATE_LIMIT.windowSeconds)) {
      return tooManyRequests("Too many check-ins from this network. Please try again shortly.", RATE_LIMIT.windowSeconds);
    }
    return body && typeof body === "object" && "token" in body ? await tokenCheckIn(body) : await formCheckIn(body);
  } catch (err) {
    console.error("Walk-in capture failed:", err);
    return serverError();
  }
}

// ---------------------------------------------------------------- returning device

async function tokenCheckIn(body: unknown) {
  const parsed = walkInTokenSchema.safeParse(body);
  // Unknown and malformed tokens get the same answer: the page clears the token and shows the form.
  const unknownDevice = () =>
    NextResponse.json({ code: "UNKNOWN_DEVICE", message: "Please check in with the form." }, { status: 401 });
  if (!parsed.success) return unknownDevice();
  const { venue, token } = parsed.data;

  const guest: any = await Guest.findOne({ deviceToken: hashToken(token) })
    .select("firstName welcomeRewardUnlockedAt rewardsClaimed")
    .lean();
  if (!guest) return unknownDevice();

  // The visit copies contact details and consent from the guest's last form check-in.
  const last: any = await WalkIn.findOne({ guestId: guest._id }).sort({ createdAt: -1 }).lean();
  if (!last) return unknownDevice();

  const reward = welcomeRewardStatus(guest);
  // Page reloads and repeat scans within 10 minutes are the same visit.
  if (Date.now() - new Date(last.createdAt).getTime() < DUPLICATE_WINDOW_MS) {
    return NextResponse.json({ success: true, duplicate: true, firstName: guest.firstName, reward });
  }

  const now = new Date();
  const walkInId = new Types.ObjectId();
  await WalkIn.create({
    _id: walkInId,
    venue,
    source: "walk-in",
    firstName: last.firstName,
    lastName: last.lastName,
    phone: last.phone,
    phoneCountry: last.phoneCountry,
    email: last.email,
    birthday: last.birthday,
    consent: true,
    consentAt: last.consentAt, // consent was given (and timestamped) on the form
    privacyVersion: last.privacyVersion,
    guestId: guest._id,
  });
  await Guest.updateOne(
    { _id: guest._id },
    {
      $set: { lastWalkInAt: now },
      $inc: { visitCount: 1 },
      $push: { visitHistory: { venue, visitedAt: now, walkInId } },
    }
  );
  // No email here: guests only get the one reward email, on their first check-in.
  return NextResponse.json({ success: true, firstName: guest.firstName, reward }, { status: 201 });
}

// ---------------------------------------------------------------- form check-in

async function formCheckIn(body: unknown) {
  const parsed = walkInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: parsed.error.issues[0].message }, { status: 400 });
  }
  const data = parsed.data;

  const phone = normalizePhone(data.phoneCountry, data.phone);
  if (!phone) {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: "Please enter a valid phone number." }, { status: 400 });
  }

  // Every form check-in gets a fresh token for this browser (replacing any earlier device's).
  const deviceToken = generateDeviceToken();

  // Same phone + venue in the last 10 minutes = a resubmission, not a new visit.
  // Respond as success so the guest sees the same screen again
  // (including the reward ticket if this check-in is what unlocked it).
  const recent = await WalkIn.exists({
    venue: data.venue,
    phone,
    createdAt: { $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
  });
  if (recent) {
    const existing: any = await Guest.findOneAndUpdate(
      { email: data.email },
      { $set: { deviceToken: hashToken(deviceToken) } },
      { new: true }
    )
      .select("welcomeRewardUnlockedAt rewardsClaimed")
      .lean();
    const reward = welcomeRewardStatus(existing);
    const justUnlocked =
      reward === "unclaimed" && Date.now() - new Date(existing.welcomeRewardUnlockedAt).getTime() < DUPLICATE_WINDOW_MS;
    return NextResponse.json({
      success: true,
      duplicate: true,
      newGuest: justUnlocked,
      reward,
      ...(existing && { deviceToken }),
    });
  }

  // One welcome appetizer per phone number as well as per email: a new email with a phone
  // number we've already seen (on a walk-in or a reservation) doesn't unlock another one.
  const phoneSeen = !!(
    (await WalkIn.exists({ venue: data.venue, phone })) ||
    (await Guest.exists({ phone, email: { $ne: data.email } }))
  );

  const now = new Date();
  const walkInId = new Types.ObjectId();
  const { guest, isNew } = await upsertGuest(data.email, {
    firstName: data.firstName,
    lastName: data.lastName,
    phone,
    birthday: data.birthday,
    venue: data.venue,
    walkInId,
    deviceTokenHash: hashToken(deviceToken),
    unlockReward: !phoneSeen,
    now,
  });

  await WalkIn.create({
    _id: walkInId,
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

  // New guest (email and phone never seen before) = welcome reward unlocked: email the card.
  // This is the only email a walk-in ever gets. sendEmail() never throws and times out,
  // so check-in still succeeds; the page falls back to "show this screen" if it failed.
  const newGuest = isNew && !phoneSeen;
  let emailSent = false;
  if (newGuest) {
    emailSent = await sendWelcomeRewardEmail({ email: data.email, firstName: data.firstName, lastName: data.lastName }, now);
    if (!emailSent) console.error(`[walkins] welcome reward email to ${data.email} was not sent`);
  }
  return NextResponse.json(
    { success: true, newGuest, emailSent, reward: welcomeRewardStatus(guest), deviceToken },
    { status: 201 }
  );
}

/**
 * Link the walk-in to the shared Guest record (same collection reservations use),
 * matched by email, and log the visit on it. Existing guests keep their name/phone from
 * earlier bookings; new guests are created from the walk-in details and (unless their phone
 * number was already used) unlock the welcome reward. isNew comes from the upsert itself,
 * so two simultaneous check-ins can't both unlock it.
 */
async function upsertGuest(
  email: string,
  info: {
    firstName: string;
    lastName: string;
    phone: string;
    birthday?: { month: number; day: number };
    venue: string;
    walkInId: Types.ObjectId;
    deviceTokenHash: string;
    unlockReward: boolean;
    now: Date;
  }
) {
  const run = () =>
    Guest.findOneAndUpdate(
      { email },
      {
        $set: {
          lastWalkInAt: info.now,
          deviceToken: info.deviceTokenHash,
          ...(info.birthday && { birthday: info.birthday }),
        },
        $min: { firstWalkInAt: info.now }, // sets it if missing, never moves it later
        $inc: { visitCount: 1 },
        $push: { visitHistory: { venue: info.venue, visitedAt: info.now, walkInId: info.walkInId } },
        $setOnInsert: {
          firstName: info.firstName,
          lastName: info.lastName,
          phone: info.phone,
          ...(info.unlockReward && { welcomeRewardUnlockedAt: info.now }),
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
  return { guest: res.value as any, isNew: !res.lastErrorObject?.updatedExisting };
}
