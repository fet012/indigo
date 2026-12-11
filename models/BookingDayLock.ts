// models/BookingDayLock.ts
// One tiny document per date, written at the start of every booking transaction for that date.
// Two simultaneous bookings for the same day both write it, so MongoDB aborts one and it retries
// after the other commits. That makes "sum of guests + new party <= daily capacity" strict.
// Holds no business data; the headcount is always summed from Booking.
import mongoose, { Schema } from "mongoose";

const BookingDayLockSchema = new Schema({
  date: { type: String, required: true, unique: true }, // YYYY-MM-DD
  version: { type: Number, default: 0 },
});

export default mongoose.models.BookingDayLock || mongoose.model("BookingDayLock", BookingDayLockSchema);
