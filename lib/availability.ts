// lib/availability.ts
// Daily capacity model: a date is full when the guests in its active bookings
// ("confirmed" + "seated") reach venueConfig.booking.dailyCapacity. Time of day doesn't matter.
import mongoose, { type ClientSession } from "mongoose";
import Booking from "@/models/Booking";
import Guest from "@/models/Guest";
import BookingDayLock from "@/models/BookingDayLock";
import { venueConfig } from "./venue.config";
import { generateManageToken, hashToken } from "./tokens";

/** Statuses that take up capacity. Cancelled, no-show and completed bookings free their seats. */
export const ACTIVE_STATUSES = ["confirmed", "seated"];

export const fullyBookedMessage = () =>
  `Sorry for the inconvenience, but Indigo is fully booked for this date. Please select another date or contact our customer service: ${venueConfig.phone}.`;

/** Table size for the floor plan: 1–2 → 2-seater, 3–4 → 4-seater, 5+ → 6-seater (staff join tables for 7+). */
export const poolSizeFor = (partySize: number): 2 | 4 | 6 => (partySize <= 2 ? 2 : partySize <= 4 ? 4 : 6);

/** Sum of partySize over the date's active bookings. One aggregate on the { date, time } index. */
export async function guestsBookedOn(date: string, session?: ClientSession): Promise<number> {
  const [row] = await Booking.aggregate<{ guests: number }>([
    { $match: { date, status: { $in: ACTIVE_STATUSES } } },
    { $group: { _id: null, guests: { $sum: "$partySize" } } },
  ]).session(session ?? null);
  return row?.guests ?? 0;
}

export async function getDayCapacity(date: string) {
  const capacity = venueConfig.booking.dailyCapacity;
  const booked = await guestsBookedOn(date);
  const remaining = Math.max(0, capacity - booked);
  return { capacity, booked, remaining, isFullyBooked: remaining === 0 };
}

type NewBooking = {
  date: string;
  time: string;
  partySize: number;
  guest: {
    title?: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    occasion?: string;
    birthday?: { month: number; day: number };
    dietary?: string[];
    specialRequests?: string;
  };
};

class CapacityError extends Error {
  constructor(public remaining: number) {
    super("CAPACITY");
  }
}

/**
 * Create a booking in a transaction. Online bookings pass enforceCapacity: true;
 * staff bookings from the dashboard pass false and may take the day over the limit.
 */
export async function createBooking(
  data: NewBooking,
  opts: { source: "web" | "staff"; enforceCapacity: boolean; createdBy?: string }
) {
  const { date, time, partySize, guest } = data;
  const capacity = venueConfig.booking.dailyCapacity;
  const manageToken = generateManageToken();

  const attempt = async () => {
    const session = await mongoose.startSession();
    try {
      let created: any;
      // withTransaction retries the whole function on write conflicts (see BookingDayLock).
      await session.withTransaction(async () => {
        await BookingDayLock.updateOne({ date }, { $inc: { version: 1 } }, { upsert: true, session });

        if (opts.enforceCapacity) {
          const booked = await guestsBookedOn(date, session);
          if (booked + partySize > capacity) throw new CapacityError(Math.max(0, capacity - booked));
        }

        const guestRecord = await Guest.findOneAndUpdate(
          { email: guest.email.toLowerCase() },
          {
            $set: {
              firstName: guest.firstName,
              lastName: guest.lastName,
              phone: guest.phone,
              ...(guest.title && { title: guest.title }),
              ...(guest.dietary?.length && { lastDietary: guest.dietary.join(", ") }),
              ...(guest.occasion && { lastOccasion: guest.occasion }),
              lastBookingAt: new Date(),
              // Only overwrite a stored birthday when the guest gave one this time.
              ...(guest.birthday && { birthday: guest.birthday }),
            },
            $setOnInsert: { firstBookingAt: new Date() },
          },
          { upsert: true, new: true, session }
        );

        const [booking] = await Booking.create(
          [
            {
              reference: generateReference(),
              guestId: guestRecord._id,
              date,
              time,
              partySize,
              poolSize: poolSizeFor(partySize),
              occasion: guest.occasion,
              specialRequests: guest.specialRequests,
              dietary: guest.dietary,
              status: "confirmed",
              source: opts.source,
              manageTokenHash: hashToken(manageToken),
              events: opts.createdBy ? [{ at: new Date(), by: opts.createdBy, action: "created by staff" }] : [],
            },
          ],
          { session }
        );
        created = booking;
      });
      return created;
    } finally {
      await session.endSession();
    }
  };

  try {
    let booking;
    try {
      booking = await attempt();
    } catch (err: any) {
      // First booking ever for a date: two simultaneous upserts of its lock can collide once.
      if (err?.code !== 11000) throw err;
      booking = await attempt();
    }
    return { success: true as const, booking, manageToken };
  } catch (err) {
    if (err instanceof CapacityError) {
      return {
        success: false as const,
        error:
          err.remaining === 0
            ? fullyBookedMessage()
            : `Indigo only has room for ${err.remaining} more ${err.remaining === 1 ? "guest" : "guests"} on this date. Please choose a smaller party or another date, or contact our customer service: ${venueConfig.phone}.`,
      };
    }
    throw err;
  }
}

function generateReference() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "IND-";
  for (let i = 0; i < 6; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
  return result;
}
