// lib/availability.ts
import mongoose from "mongoose";
import SlotUsage from "@/models/SlotUsage";
import Booking from "@/models/Booking";
import Guest from "@/models/Guest";
import { venueConfig } from "./venue.config";
import { generateManageToken, hashToken } from "./tokens";

export async function checkAvailability(date: string, time: string, partySize: number) {
  let poolSize: 2 | 4 | 6 = 2;
  if (partySize >= 3 && partySize <= 4) poolSize = 4;
  if (partySize >= 5 && partySize <= 6) poolSize = 6;

  const blocks = generateTimeBlocks(time, venueConfig.booking.durationMinutes);
  const capacity = (venueConfig.tables as any)[`pool${poolSize}`];

  const usages = await SlotUsage.find({ date, poolSize, block: { $in: blocks } });
  const usageMap = new Map(usages.map(u => [u.block, u.count]));

  for (const block of blocks) {
    if ((usageMap.get(block) || 0) >= capacity) {
      return { available: false, poolSize, blocks };
    }
  }

  return { available: true, poolSize, blocks };
}

function generateTimeBlocks(startTime: string, durationMinutes: number): string[] {
  const blocks: string[] = [];
  const [hour, minute] = startTime.split(":").map(Number);
  let current = hour * 60 + minute;
  for (let i = 0; i < durationMinutes; i += 30) {
    const h = Math.floor(current / 60).toString().padStart(2, "0");
    const m = (current % 60).toString().padStart(2, "0");
    blocks.push(`${h}:${m}`);
    current += 30;
  }
  return blocks;
}

export async function createBookingSafe(data: any) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { date, time, partySize, guest } = data;

    const availability = await checkAvailability(date, time, partySize);
    if (!availability.available) throw new Error("SLOT_UNAVAILABLE");

    const { poolSize, blocks } = availability;
    const capacity = (venueConfig.tables as any)[`pool${poolSize}`];

    for (const block of blocks) {
      const result = await SlotUsage.findOneAndUpdate(
        { date, poolSize, block, count: { $lt: capacity } },
        { $inc: { count: 1 } },
        { upsert: true, new: true, session }
      );
      if (!result) throw new Error("SLOT_UNAVAILABLE");
    }

    const guestRecord = await Guest.findOneAndUpdate(
      { email: guest.email.toLowerCase() },
      {
        $set: {
          firstName: guest.firstName,
          lastName: guest.lastName,
          phone: guest.phone,
          lastDietary: guest.dietary?.join(", "),
          lastOccasion: guest.occasion,
          lastBookingAt: new Date(),
          // Only overwrite a stored birthday when the guest gave one this time.
          ...(guest.birthday && { birthday: guest.birthday }),
        },
        $setOnInsert: { firstBookingAt: new Date() },
      },
      { upsert: true, new: true, session }
    );

    const manageToken = generateManageToken();
    const manageTokenHash = hashToken(manageToken);
    const reference = generateReference();

    const booking = await Booking.create(
      [
        {
          ...data,
          // These arrive inside data.guest; the Booking schema stores them at the top level.
          occasion: guest.occasion,
          specialRequests: guest.specialRequests,
          dietary: guest.dietary,
          reference,
          guestId: guestRecord._id,
          poolSize,
          status: "confirmed",
          source: "web",
          manageTokenHash,
        },
      ],
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    return { success: true, booking: booking[0], manageToken };
  } catch (error: any) {
    await session.abortTransaction();
    session.endSession();
    if (error.message === "SLOT_UNAVAILABLE") {
      return { success: false, error: "That time was just taken. Please select another slot." };
    }
    throw error;
  }
}

function generateReference() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "IND-";
  for (let i = 0; i < 6; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
  return result;
}