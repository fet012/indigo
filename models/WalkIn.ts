// models/WalkIn.ts
// Walk-in guest capture (QR code at the venue). Kept separate from Booking:
// a walk-in never consumes table capacity. Each document is ONE visit — repeat
// customers show up as multiple WalkIn records sharing the same email/guestId.
import mongoose, { Schema, Document, Types } from "mongoose";

export const WALK_IN_VENUES = ["indigo"] as const;
export type WalkInVenue = (typeof WALK_IN_VENUES)[number];

export interface IWalkIn extends Document {
  venue: WalkInVenue;
  source: "walk-in";
  firstName: string;
  lastName: string;
  phone: string; // E.164, e.g. +2349024590000
  phoneCountry: string; // ISO 3166-1 alpha-2, e.g. NG
  email: string;
  birthday?: { day: number; month: number }; // optional, no year; also copied to Guest.birthday
  consent: true;
  consentAt: Date;
  privacyVersion: string; // which privacy policy text the guest agreed to
  guestId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const WalkInSchema = new Schema<IWalkIn>(
  {
    venue: { type: String, enum: WALK_IN_VENUES, required: true },
    source: { type: String, enum: ["walk-in"], default: "walk-in" },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    phone: { type: String, required: true },
    phoneCountry: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    birthday: { type: { day: Number, month: Number }, default: undefined },
    // No default: consent must be explicitly given (Nigeria Data Protection Act 2023).
    consent: {
      type: Boolean,
      required: true,
      validate: { validator: (v: boolean) => v === true, message: "Consent is required" },
    },
    consentAt: { type: Date, required: true },
    privacyVersion: { type: String, required: true },
    guestId: { type: Schema.Types.ObjectId, ref: "Guest" },
  },
  { timestamps: true }
);

// Duplicate check: "same phone + venue in the last 10 minutes" (enforced in the API route).
WalkInSchema.index({ venue: 1, phone: 1, createdAt: -1 });
// Dashboard listing by date range.
WalkInSchema.index({ venue: 1, createdAt: -1 });
// Returning device: the guest's latest visit.
WalkInSchema.index({ guestId: 1, createdAt: -1 });
// Repeat-visit counting.
WalkInSchema.index({ venue: 1, email: 1 });

export default mongoose.models.WalkIn || mongoose.model<IWalkIn>("WalkIn", WalkInSchema);
