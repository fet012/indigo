// models/WifiSignup.ts
// Guest Wi-Fi sign-ups from the links page (/?from=qr). Fully separate from walk-ins and the
// welcome reward: never creates a WalkIn or Guest, never counts as a visit, never affects
// appetizer eligibility. One document per form sign-up.
import mongoose, { Schema, Document } from "mongoose";

export interface IWifiSignup extends Document {
  firstName: string;
  phone: string; // E.164
  phoneCountry: string; // ISO 3166-1 alpha-2
  email: string;
  consentAt: Date;
  privacyVersion: string;
  marketingOptIn: boolean;
  /** SHA-256 of the device token kept in the guest's browser (indigo_wifi_token). */
  deviceToken: string;
  createdAt: Date;
  updatedAt: Date;
}

const WifiSignupSchema = new Schema<IWifiSignup>(
  {
    firstName: { type: String, required: true, trim: true },
    phone: { type: String, required: true },
    phoneCountry: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    consentAt: { type: Date, required: true },
    privacyVersion: { type: String, required: true },
    marketingOptIn: { type: Boolean, default: false },
    deviceToken: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

WifiSignupSchema.index({ createdAt: -1 });

export default mongoose.models.WifiSignup || mongoose.model<IWifiSignup>("WifiSignup", WifiSignupSchema);
