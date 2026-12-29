import mongoose, { Schema, Document } from "mongoose";

export interface IGuest extends Document {
  email: string;
  title?: string; // 👈 Added
  firstName: string;
  lastName: string;
  phone: string;
  birthday?: { day: number; month: number }; // 👈 Added
  visitCount: number; // +1 per walk-in visit (form check-in or recognised device)
  visitHistory: Array<{ venue: string; visitedAt: Date; walkInId?: mongoose.Types.ObjectId }>;
  deviceToken?: string; // SHA-256 of the token saved on the guest's phone (/welcome auto check-in)
  guestCode?: string; // Guest ID said to claim rewards, e.g. "NGOZI2222" (lib/guestCode.ts); never changes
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
  welcomeRewardValidUntil?: Date; // last moment to redeem it; missing on older cards, which never expire
  // Latest birthday reward (free appetizer), issued by GET /api/cron/birthdays. One per guest per year.
  birthdayReward?: { year: number; issuedAt: Date; validUntil: Date };
  rewardsClaimed: Array<{
    type: "welcome_appetizer" | "birthday_appetizer";
    year?: number; // birthday_appetizer: which year's reward
    claimedAt: Date;
    claimedBy?: string;
    walkInId?: mongoose.Types.ObjectId;
  }>;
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
    visitHistory: [{
      _id: false,
      venue: { type: String, required: true },
      visitedAt: { type: Date, required: true },
      walkInId: { type: Schema.Types.ObjectId, ref: "WalkIn" },
    }],
    // Only the hash is stored, so a database leak can't be used to check in as a guest.
    deviceToken: { type: String, index: { unique: true, sparse: true } },
    guestCode: { type: String, index: { unique: true, sparse: true } },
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
    welcomeRewardValidUntil: Date,
    birthdayReward: { type: { year: Number, issuedAt: Date, validUntil: Date }, default: undefined },
    rewardsClaimed: [{
      _id: false,
      type: { type: String, enum: ["welcome_appetizer", "birthday_appetizer"], required: true },
      year: Number,
      claimedAt: { type: Date, required: true },
      claimedBy: String, // staff email
      walkInId: { type: Schema.Types.ObjectId, ref: "WalkIn" },
    }],
    emailOptOut: { type: Boolean, default: false },
    unsubscribedAt: Date,
  },
  { timestamps: true }
);

// Walk-in reward check: one welcome appetizer per phone number.
GuestSchema.index({ phone: 1 });
// Daily birthday email: guests whose birthday is today.
GuestSchema.index({ "birthday.month": 1, "birthday.day": 1 });

export default mongoose.models.Guest || mongoose.model<IGuest>("Guest", GuestSchema);