// lib/adminBookings.ts (server only) — reservations list for the staff dashboard.
// Shared by the /admin page (first render) and GET /api/admin/bookings (date changes).
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import Guest from "@/models/Guest";
import { escapeRegex, MAX_SUGGESTIONS, MIN_SEARCH, searchPatterns, type GuestSuggestion } from "@/lib/guestSearch";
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

/** Guest filter for typed text (rules in lib/guestSearch.ts), or null if nothing in it can match a guest. */
function guestFilter(p: ReturnType<typeof searchPatterns>) {
  const or: Record<string, unknown>[] = [];
  if (p.words.length) or.push({ $and: p.words.map((w) => ({ $or: [{ firstName: w }, { lastName: w }] })) });
  if (p.email) or.push({ email: p.email });
  if (p.phone) or.push({ phone: p.phone });
  if (p.guestCode) or.push({ guestCode: p.guestCode });
  return or.length ? { $or: or } : null;
}

/** Staff search across ALL dates by guest name, email, phone, Guest ID or booking reference. */
export async function searchBookings(q: string, limit = 50): Promise<AdminBooking[]> {
  if (q.trim().length < MIN_SEARCH) return [];
  await dbConnect();
  const patterns = searchPatterns(q);
  const filter = guestFilter(patterns);
  const or: Record<string, unknown>[] = [{ reference: new RegExp(escapeRegex(q.trim().slice(0, 100)), "i") }];
  const guests = filter ? await Guest.find(filter).select("_id").limit(500).lean() : [];
  if (guests.length) or.push({ guestId: { $in: guests.map((g: any) => g._id) } });
  return findBookings({ $or: or }, limit);
}

/** Every reservation of one guest, newest first. */
export async function bookingsForGuest(guestId: string, limit = 50): Promise<AdminBooking[]> {
  await dbConnect();
  return findBookings({ guestId }, limit);
}

async function findBookings(filter: Record<string, unknown>, limit: number) {
  const bookings: any[] = await Booking.find(filter)
    .select(BOOKING_FIELDS)
    .populate("guestId", GUEST_FIELDS)
    .sort({ date: -1, time: -1 })
    .limit(limit)
    .lean();
  return bookings.map(toAdminBooking);
}

/** Guests for the search bar while staff type: due soonest first, then the best name matches. */
export async function suggestGuests(q: string): Promise<GuestSuggestion[]> {
  if (q.trim().length < MIN_SEARCH) return [];
  await dbConnect();
  const p = searchPatterns(q);
  const or: Record<string, unknown>[] = [];
  const filter = guestFilter(p);
  if (filter) or.push(filter);
  if (p.reference) {
    const byRef: any[] = await Booking.find({ reference: p.reference }).select("guestId").limit(MAX_SUGGESTIONS).lean();
    if (byRef.length) or.push({ _id: { $in: byRef.map((b) => b.guestId) } });
  }
  if (!or.length) return [];

  // Every typed word starts a name, rather than sitting in the middle of one.
  const starts = p.wordStarts.map((regex) => ({
    $or: ["$firstName", "$lastName"].map((input) => ({ $regexMatch: { input, regex } })),
  }));
  // One query: names starting with the text first, then most recently active, each with their reservations.
  const guests = await Guest.aggregate<any>([
    { $match: { $or: or } },
    { $project: { firstName: 1, lastName: 1, phone: 1, email: 1, visitCount: 1, updatedAt: 1, starts: { $and: starts } } },
    { $sort: { starts: -1, updatedAt: -1 } },
    { $limit: 30 },
    {
      $lookup: {
        from: Booking.collection.name,
        let: { guestId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$guestId", "$$guestId"] } } },
          { $sort: { date: -1, time: -1 } },
          { $limit: 20 },
          { $project: { _id: 0, date: 1, time: 1, partySize: 1, status: 1, reference: 1 } },
        ],
        as: "bookings",
      },
    },
  ]);

  const today = lagosToday();
  const due = (g: any) => g.bookings.filter((b: any) => b.date >= today && ["confirmed", "seated"].includes(b.status)).pop();
  return guests
    .map((g) => ({ g, next: due(g) }))
    .sort((a, b) => (a.next?.date ?? "9999").localeCompare(b.next?.date ?? "9999")) // stable: keeps the order above within a date
    .slice(0, MAX_SUGGESTIONS)
    .map(({ g, next }) => ({
      guestId: String(g._id),
      name: `${g.firstName} ${g.lastName}`.trim(),
      phone: g.phone,
      email: g.email,
      booking: next ?? g.bookings[0],
      visits: g.visitCount ?? 0,
    }));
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
