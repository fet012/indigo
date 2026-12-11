import mongoose, { Schema, Document } from "mongoose";

export interface IGuest extends Document {
  email: string;
  title?: string; // 👈 Added
  firstName: string;
  lastName: string;
  phone: string;
  birthday?: { day: number; month: number }; // 👈 Added
  visitCount: number;
  noShowCount: number;
  vip: boolean;
  notes?: string;
  lastDietary?: string;
  lastOccasion?: string;
  firstBookingAt?: Date;
  lastBookingAt?: Date;
  firstWalkInAt?: Date; // set by /api/walkins; visit counts come from the WalkIn collection
  lastWalkInAt?: Date;
  welcomeRewardUnlockedAt?: Date; // set when a NEW guest checks in at /welcome (free appetizer)
  rewardsClaimed: Array<{ type: "welcome_appetizer"; claimedAt: Date; claimedBy?: string; walkInId?: mongoose.Types.ObjectId }>;
  emailOptOut: boolean; // true = unsubscribed from marketing/birthday email (via /unsubscribe)
  unsubscribedAt?: Date;
}

const GuestSchema = new Schema<IGuest>(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    title: String, // 👈 Added
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    phone: { type: String, required: true },
    birthday: { day: Number, month: Number }, // 👈 Added
    visitCount: { type: Number, default: 0 },
    noShowCount: { type: Number, default: 0 },
    vip: { type: Boolean, default: false },
    notes: String,
    lastDietary: String,
    lastOccasion: String,
    firstBookingAt: Date,
    lastBookingAt: Date,
    firstWalkInAt: Date,
    lastWalkInAt: Date,
    welcomeRewardUnlockedAt: Date,
    rewardsClaimed: [{
      _id: false,
      type: { type: String, enum: ["welcome_appetizer"], required: true },
      claimedAt: { type: Date, required: true },
      claimedBy: String, // staff email
      walkInId: { type: Schema.Types.ObjectId, ref: "WalkIn" },
    }],
    emailOptOut: { type: Boolean, default: false },
    unsubscribedAt: Date,
  },
  { timestamps: true }
);

export default mongoose.models.Guest || mongoose.model<IGuest>("Guest", GuestSchema);