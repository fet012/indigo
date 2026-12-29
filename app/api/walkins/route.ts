// app/api/walkins/route.ts
// Public endpoint for the /welcome QR page. Never touches Booking. Two kinds of POST:
//   - Form check-in: { venue, firstName, lastName, email, phoneCountry, phone, birthday?, consent }
//     Logs a visit and returns a `deviceToken` that the page saves in the browser.
//   - Returning device: { venue, returning: true, token? }. No form fields: the cookie set at the last
//     check-in (or an older saved token) identifies the guest. Sent automatically when they scan the
//     QR code (links page) or open /welcome.
// Both only work during opening hours (openNight() in lib/hours.ts), and a guest has at most one
// visit per day, however they check in. The form counts one per email AND per phone number.
// DELETE forgets the device ("Not you?").
// Either way a visit = one WalkIn document + one Guest.visitHistory entry + Guest.visitCount + 1.
// The database is ~0.2s away per query, so independent queries run in parallel (Promise.all).
import { NextResponse } from "next/server";
import { Types } from "mongoose";
import dbConnect from "@/lib/db";
import WalkIn from "@/models/WalkIn";
import Guest from "@/models/Guest";
import { walkInSchema, walkInReturningSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/phone";
import { isIpRateLimited, tooManyRequests } from "@/lib/rateLimit";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy";
import { welcomeRewardExpiry, welcomeRewardStatus } from "@/lib/rewards";
import { sendWelcomeRewardEmail } from "@/lib/email";
import { ensureGuestCode } from "@/lib/guestCodeStore";
import { formatGuestCode } from "@/lib/guestCode";
import { hoursSummary, openNight } from "@/lib/hours";
import { deviceTokenFromCookie, forgetDeviceCookies, rememberDevice } from "@/lib/walkinCookies";
import { generateDeviceToken, hashToken } from "@/lib/tokens";

// Resending the form this soon after unlocking the reward shows the ticket again.
const TICKET_WINDOW_MS = 10 * 60 * 1000;
// Generous on purpose: guests on the venue Wi-Fi share one public IP.
const RATE_LIMIT = { max: 30, windowSeconds: 10 * 60 };

const rateLimited = () =>
  tooManyRequests("Too many check-ins from this network. Please try again shortly.", RATE_LIMIT.windowSeconds);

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
    // Each check-in runs this alongside its first reads, and writes nothing until it has passed.
    const isLimited = () => isIpRateLimited(req, "walkin", RATE_LIMIT.max, RATE_LIMIT.windowSeconds);
    return body && typeof body === "object" && ("returning" in body || "token" in body)
      ? await returningCheckIn(body, isLimited)
      : await formCheckIn(body, isLimited);
  } catch (err) {
    console.error("Walk-in capture failed:", err);
    return serverError();
  }
}

export async function DELETE() {
  return forgetDeviceCookies(NextResponse.json({ success: true }));
}

// ---------------------------------------------------------------- returning device

async function returningCheckIn(body: unknown, isLimited: () => Promise<boolean>) {
  const parsed = walkInReturningSchema.safeParse(body);
  // Unknown and malformed tokens get the same answer: the page forgets the device and shows the form.
  const unknownDevice = () =>
    forgetDeviceCookies(NextResponse.json({ code: "UNKNOWN_DEVICE", message: "Please check in with the form." }, { status: 401 }));
  const tokens = [parsed.data?.token, deviceTokenFromCookie()].filter((t): t is string => !!t);
  if (!parsed.success || !tokens.length) return (await isLimited()) ? rateLimited() : unknownDevice();
  const { venue } = parsed.data;

  // The guest and their last visit in one query. The new visit copies contact details and consent
  // from that last one.
  const [limited, guests] = await Promise.all([
    isLimited(),
    Guest.aggregate<any>([
      { $match: { deviceToken: { $in: tokens.map(hashToken) } } },
      {
        $lookup: {
          from: WalkIn.collection.name,
          let: { guestId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$guestId", "$$guestId"] } } },
            { $sort: { createdAt: -1 } },
            { $limit: 1 },
          ],
          as: "visits",
        },
      },
      {
        $project: {
          firstName: 1, phone: 1, guestCode: 1, deviceToken: 1, lastWalkInAt: 1,
          welcomeRewardUnlockedAt: 1, welcomeRewardValidUntil: 1, rewardsClaimed: 1, visits: 1,
        },
      },
    ]),
  ]);
  if (limited) return rateLimited();
  const token = tokens.find((t) => guests.some((g) => g.deviceToken === hashToken(t)));
  const guest = token && guests.find((g) => g.deviceToken === hashToken(token));
  const last = guest?.visits[0];
  if (!token || !last) return unknownDevice();

  const now = new Date();
  const respond = (extra: object, status = 200) =>
    rememberDevice(
      NextResponse.json({ success: true, firstName: guest.firstName, reward: welcomeRewardStatus(guest), ...extra }, { status }),
      token
    );

  // Opening the page isn't proof of being at the venue, so it only counts while we're open.
  const open = openNight(now.getTime());
  if (!open) return respond({ closed: true });
  const { night, since } = open;
  if (guest.lastWalkInAt && new Date(guest.lastWalkInAt) >= since) return respond({ duplicate: true, night });

  // The date condition makes this update the one that claims tonight's visit, so two tabs
  // checking in at the same moment still count once.
  const walkInId = new Types.ObjectId();
  const claimed = await Guest.updateOne(
    { _id: guest._id, $or: [{ lastWalkInAt: { $exists: false } }, { lastWalkInAt: { $lt: since } }] },
    {
      $set: { lastWalkInAt: now },
      $inc: { visitCount: 1 },
      $push: { visitHistory: { venue, visitedAt: now, walkInId } },
    }
  );
  if (claimed.modifiedCount === 0) return respond({ duplicate: true, night });

  try {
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
  } catch (err) {
    // Release tonight's visit, so trying again isn't treated as a repeat.
    await Guest.updateOne(
      { _id: guest._id },
      {
        ...(guest.lastWalkInAt ? { $set: { lastWalkInAt: guest.lastWalkInAt } } : { $unset: { lastWalkInAt: 1 } }),
        $inc: { visitCount: -1 },
        $pull: { visitHistory: { walkInId } },
      }
    );
    throw err;
  }
  await ensureGuestCode(guest); // guests from before Guest IDs existed get theirs now
  // No email here: guests only get the one reward email, on their first check-in.
  return respond({ night }, 201);
}

// ---------------------------------------------------------------- form check-in

async function formCheckIn(body: unknown, isLimited: () => Promise<boolean>) {
  const open = openNight();
  if (!open) {
    if (await isLimited()) return rateLimited();
    return NextResponse.json(
      { code: "CLOSED", message: `Check-in is only open when we are: ${hoursSummary()}. Please scan the code again then.` },
      { status: 403 }
    );
  }

  const parsed = walkInSchema.safeParse(body);
  if (!parsed.success) {
    if (await isLimited()) return rateLimited();
    return NextResponse.json({ code: "VALIDATION_ERROR", message: parsed.error.issues[0].message }, { status: 400 });
  }
  const data = parsed.data;

  const phone = normalizePhone(data.phoneCountry, data.phone);
  if (!phone) {
    if (await isLimited()) return rateLimited();
    return NextResponse.json({ code: "VALIDATION_ERROR", message: "Please enter a valid phone number." }, { status: 400 });
  }

  // Every form check-in gets a fresh token for this browser (replacing any earlier device's).
  const deviceToken = generateDeviceToken();

  // One form per person per day. Same email today = the same visit: respond as success, so the guest
  // sees the same screen again (including the reward ticket if this check-in is what unlocked it).
  // Same phone number today with another email = refused, and nothing is saved.
  // Also: one welcome appetizer per phone number as well as per email. A new email with a phone
  // number we've already seen (on a walk-in or a reservation) doesn't unlock another one.
  const [limited, lastWithPhone, guests] = await Promise.all([
    isLimited(),
    WalkIn.findOne({ venue: data.venue, phone }).sort({ createdAt: -1 }).select("createdAt").lean<{ createdAt: Date }>(),
    Guest.find({ $or: [{ email: data.email }, { phone }] }).select("email lastWalkInAt").lean<{ email: string; lastWalkInAt?: Date }[]>(),
  ]);
  if (limited) return rateLimited();
  const lastVisit = guests.find((g) => g.email === data.email)?.lastWalkInAt;
  const phoneSeen = !!lastWithPhone || guests.some((g) => g.email !== data.email);

  const alreadyCheckedIn = async () => {
    const existing: any = await Guest.findOneAndUpdate(
      { email: data.email },
      { $set: { deviceToken: hashToken(deviceToken) } },
      { new: true }
    )
      .select("phone guestCode welcomeRewardUnlockedAt welcomeRewardValidUntil rewardsClaimed")
      .lean();
    const reward = welcomeRewardStatus(existing);
    const justUnlocked =
      reward === "unclaimed" && Date.now() - new Date(existing.welcomeRewardUnlockedAt).getTime() < TICKET_WINDOW_MS;
    const res = NextResponse.json({
      success: true,
      duplicate: true,
      newGuest: justUnlocked,
      reward,
      ...(justUnlocked && { rewardValidUntil: existing.welcomeRewardValidUntil }),
      ...(justUnlocked && existing.phone === phone && existing.guestCode && { guestCode: formatGuestCode(existing.guestCode) }),
      ...(existing && { deviceToken }),
    });
    return existing ? rememberDevice(res, deviceToken) : res;
  };
  if (lastVisit && new Date(lastVisit) >= open.since) return alreadyCheckedIn();
  if (lastWithPhone && new Date(lastWithPhone.createdAt) >= open.since) {
    return NextResponse.json(
      { code: "ALREADY_CHECKED_IN", message: "This phone number has already checked in today. You can check in once per day." },
      { status: 409 }
    );
  }

  const now = new Date();
  const walkInId = new Types.ObjectId();
  const saved = await upsertGuest(data.email, {
    firstName: data.firstName,
    lastName: data.lastName,
    phone,
    birthday: data.birthday,
    venue: data.venue,
    walkInId,
    deviceTokenHash: hashToken(deviceToken),
    unlockReward: !phoneSeen,
    now,
    since: open.since,
  });
  if (!saved) return alreadyCheckedIn(); // the same form, sent twice at the same moment
  const { guest, isNew } = saved;

  const [guestCode] = await Promise.all([
    ensureGuestCode(guest),
    WalkIn.create({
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
      guestId: guest._id,
    }),
  ]);

  // New guest (email and phone never seen before) = welcome reward unlocked: email the card.
  // This is the only email a walk-in ever gets. Not awaited: sending can take seconds, and the
  // guest already has their Guest ID on screen. sendEmail() never throws and logs failures.
  const newGuest = isNew && !phoneSeen;
  if (newGuest) {
    void sendWelcomeRewardEmail(
      { email: data.email, firstName: data.firstName, lastName: data.lastName, guestCode },
      now,
      guest.welcomeRewardValidUntil
    );
  }
  const res = NextResponse.json(
    {
      success: true,
      newGuest,
      reward: welcomeRewardStatus(guest),
      deviceToken,
      // Only for the guest who just unlocked it: otherwise typing someone's email would reveal their ID.
      ...(newGuest && { guestCode: formatGuestCode(guestCode), rewardValidUntil: guest.welcomeRewardValidUntil }),
    },
    { status: 201 }
  );
  return rememberDevice(res, deviceToken);
}

/**
 * Link the walk-in to the shared Guest record (same collection reservations use),
 * matched by email, and log the visit on it. Existing guests keep their name/phone from
 * earlier bookings; new guests are created from the walk-in details and (unless their phone
 * number was already used) unlock the welcome reward. isNew comes from the upsert itself,
 * so two simultaneous check-ins can't both unlock it.
 * Returns null if this guest already has a visit since `since` (today).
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
    since: Date;
  }
) {
  const run = () =>
    Guest.findOneAndUpdate(
      // Already visited today: no match, so the upsert tries to insert and hits the unique email index.
      { email, $or: [{ lastWalkInAt: { $exists: false } }, { lastWalkInAt: { $lt: info.since } }] },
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
          ...(info.unlockReward && {
            welcomeRewardUnlockedAt: info.now,
            welcomeRewardValidUntil: welcomeRewardExpiry(info.now),
          }),
        },
      },
      { upsert: true, new: true, includeResultMetadata: true }
    );
  let res;
  try {
    res = await run();
  } catch (err: any) {
    // Either another request just created this guest, or they have already visited today.
    // Trying again tells the two apart.
    if (err?.code !== 11000) throw err;
    try {
      res = await run();
    } catch (again: any) {
      if (again?.code !== 11000) throw again;
      return null;
    }
  }
  return { guest: res.value as any, isNew: !res.lastErrorObject?.updatedExisting };
}
