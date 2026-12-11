// lib/adminBookings.ts (server only) — reservations list for the staff dashboard.
// Shared by the /admin page (first render) and GET /api/admin/bookings (date changes).
import dbConnect from "@/lib/db";
import Booking from "@/models/Booking";
import "@/models/Guest"; // registers the model for populate()

export type AdminBooking = {
  _id: string;
  reference: string;
  partySize: number;
  time: string;
  status: string;
  occasion?: string;
  specialRequests?: string;
  dietary?: string[];
  guest: { title?: string; firstName: string; lastName: string; phone: string; email: string };
};

const LAGOS_OFFSET_MS = 60 * 60 * 1000; // WAT, UTC+1, no DST
export const lagosToday = () => new Date(Date.now() + LAGOS_OFFSET_MS).toISOString().slice(0, 10);

export async function getBookingsForDate(date: string): Promise<AdminBooking[]> {
  await dbConnect();
  // Uses the { date, time } index; only the fields the table shows.
  const bookings: any[] = await Booking.find({ date })
    .select("reference partySize time status occasion specialRequests dietary guestId")
    .populate("guestId", "title firstName lastName phone email")
    .sort({ time: 1 })
    .lean();

  return bookings.map((b) => ({
    _id: String(b._id),
    reference: b.reference,
    partySize: b.partySize,
    time: b.time,
    status: b.status,
    occasion: b.occasion || undefined,
    specialRequests: b.specialRequests || undefined,
    dietary: b.dietary?.length ? b.dietary : undefined,
    guest: {
      title: b.guestId?.title || undefined,
      firstName: b.guestId?.firstName || "—",
      lastName: b.guestId?.lastName || "",
      phone: b.guestId?.phone || "",
      email: b.guestId?.email || "",
    },
  }));
}
