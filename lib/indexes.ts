// lib/indexes.ts (server only) — creates any missing MongoDB indexes, called from instrumentation.ts.
// Mongoose's automatic index creation can't be relied on here: with bufferCommands off, it fails
// silently for models loaded while the connection is still opening. Existing indexes are left alone.
import Booking from "@/models/Booking";
import BookingDayLock from "@/models/BookingDayLock";
import Guest from "@/models/Guest";
import RateLimit from "@/models/RateLimit";
import StaffUser from "@/models/StaffUser";
import WalkIn from "@/models/WalkIn";
import WifiSignup from "@/models/WifiSignup";

/** Call after dbConnect(). One model failing doesn't stop the others. */
export async function createIndexes() {
  // One after the other, so guests' own requests aren't left waiting for a free connection.
  for (const model of [Guest, WalkIn, Booking, BookingDayLock, RateLimit, StaffUser, WifiSignup]) {
    try {
      await model.createIndexes();
    } catch (err) {
      console.error(`[startup] creating indexes for ${model.modelName} failed:`, err);
    }
  }
}
