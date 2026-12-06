// models/Booking.ts
import mongoose, { Schema, Document } from "mongoose";

export interface IBooking extends Document {
  reference: string; // e.g., IND-7K4M2Q
  guestId: mongoose.Types.ObjectId;
  status: "confirmed" | "seated" | "completed" | "cancelled" | "no_show";
  partySize: number;
  poolSize: 2 | 4 | 6;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  occasion?: string;
  dietary?: string[];
  specialRequests?: string;
  manageTokenHash: string;
  source: "web" | "staff";
  emailStatus: "sent" | "failed" | "pending";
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
    occasion: String,
    dietary: [String],
    specialRequests: String,
    manageTokenHash: { type: String, required: true },
    source: { type: String, enum: ["web", "staff"], default: "web" },
    emailStatus: { type: String, enum: ["sent", "failed", "pending"], default: "pending" },
    events: [{
      at: { type: Date, default: Date.now },
      by: String,
      action: String,
      note: String,
    }],
  },
  { timestamps: true }
);

BookingSchema.index({ date: 1, time: 1 });
BookingSchema.index({ guestId: 1 });
BookingSchema.index({ status: 1 });

export default mongoose.models.Booking || mongoose.model<IBooking>("Booking", BookingSchema);