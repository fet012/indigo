import mongoose, { Schema, Document } from "mongoose";

export interface IBooking extends Document {
  reference: string;
  guestId: mongoose.Types.ObjectId;
  status: "confirmed" | "seated" | "completed" | "cancelled" | "no_show";
  partySize: number;
  poolSize: 2 | 4 | 6;
  date: string;
  time: string;
  occasion?: string; // 👈 Added
  dietary?: string[];
  specialRequests?: string;
  manageTokenHash: string;
  source: "web" | "staff";
  emailStatus: "sent" | "failed" | "pending";
  reminderSent: boolean; // 2-hour reminder email, sent by GET /api/cron/reminders
  reminderSentAt?: Date;
  events: Array<{ at: Date; by: string; action: string; note?: string }>;
}

const BookingSchema = new Schema<IBooking>(
  {
    reference: { type: String, required: true, unique: true },
    guestId: { type: Schema.Types.ObjectId, ref: "Guest", required: true },
    status: { type: String, enum: ["confirmed", "seated", "completed", "cancelled", "no_show"], default: "confirmed" },
    partySize: { type: Number, required: true },
    poolSize: { type: Number, required: true, enum: [2, 4, 6] },
    date: { type: String, required: true },
    time: { type: String, required: true },
    occasion: String, // 👈 Added
    dietary: [String],
    specialRequests: String,
    manageTokenHash: { type: String, required: true },
    source: { type: String, enum: ["web", "staff"], default: "web" },
    emailStatus: { type: String, enum: ["sent", "failed", "pending"], default: "pending" },
    reminderSent: { type: Boolean, default: false },
    reminderSentAt: Date,
    events: [{
      at: { type: Date, default: Date.now },
      by: String,
      action: String,
      note: String,
    }],
  },
  { timestamps: true }
);

// Search bar: a guest's reservations.
BookingSchema.index({ guestId: 1, date: -1 });
// Staff dashboard: reservations for one day, ordered by time.
BookingSchema.index({ date: 1, time: 1 });

export default mongoose.models.Booking || mongoose.model<IBooking>("Booking", BookingSchema);