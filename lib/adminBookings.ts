// lib/adminBookings.ts (server only) — reservations list for the staff dashboard.
// Shared by the /admin page (first render) and GET /api/admin/bookings (date changes).
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import Guest from "@/models/Guest";
import { birthdayRewardStatus, type RewardStatus } from "@/lib/rewards";

export type AdminBooking = {
  _id: string;
  date: string;
  reference: string;
  partySize: number;
  time: string;
  status: string;
  occasion?: string;
  specialRequests?: string;
  dietary?: string[];
  guest: {
    _id?: string;
    title?: string;
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    birthdayReward: RewardStatus; // birthday appetizer, while it's valid
  };
};

const LAGOS_OFFSET_MS = 60 * 60 * 1000; // WAT, UTC+1, no DST
export const lagosToday = () => new Date(Date.now() + LAGOS_OFFSET_MS).toISOString().slice(0, 10);

const BOOKING_FIELDS = "date reference partySize time status occasion specialRequests dietary guestId";
const GUEST_FIELDS = "title firstName lastName phone email birthdayReward rewardsClaimed";

export async function getBookingsForDate(date: string): Promise<AdminBooking[]> {
  await dbConnect();
  // Uses the { date, time } index; only the fields the table shows.
  const bookings: any[] = await Booking.find({ date })
    .select(BOOKING_FIELDS)
    .populate("guestId", GUEST_FIELDS)
    .sort({ time: 1 })
    .lean();
  return bookings.map(toAdminBooking);
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Staff search across ALL dates by booking reference, guest email or guest phone.
 * Phone matching ignores spaces and the leading 0, so "0803 123 4567" finds +2348031234567.
 */
export async function searchBookings(q: string, limit = 50): Promise<AdminBooking[]> {
  const query = q.trim().slice(0, 100);
  if (query.length < 3) return [];
  await dbConnect();

  const or: Record<string, unknown>[] = [{ reference: new RegExp(escapeRegex(query), "i") }];
  const guestOr: Record<string, unknown>[] = [{ email: new RegExp(escapeRegex(query), "i") }];
  const digits = query.replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length >= 4) guestOr.push({ phone: new RegExp(digits) });

  const guests = await Guest.find({ $or: guestOr }).select("_id").limit(500).lean();
  if (guests.length) or.push({ guestId: { $in: guests.map((g: any) => g._id) } });

  const bookings: any[] = await Booking.find({ $or: or })
    .select(BOOKING_FIELDS)
    .populate("guestId", GUEST_FIELDS)
    .sort({ date: -1, time: -1 })
    .limit(limit)
    .lean();
  return bookings.map(toAdminBooking);
}

function toAdminBooking(b: any): AdminBooking {
  return {
    _id: String(b._id),
    date: b.date,
    reference: b.reference,
    partySize: b.partySize,
    time: b.time,
    status: b.status,
    occasion: b.occasion || undefined,
    specialRequests: b.specialRequests || undefined,
    dietary: b.dietary?.length ? b.dietary : undefined,
    guest: {
      _id: b.guestId?._id ? String(b.guestId._id) : undefined,
      birthdayReward: birthdayRewardStatus(b.guestId),
      title: b.guestId?.title || undefined,
      firstName: b.guestId?.firstName || "—",
      lastName: b.guestId?.lastName || "",
      phone: b.guestId?.phone || "",
      email: b.guestId?.email || "",
    },
  };
}
