// models/Review.ts
// Private guest reviews from /review. Visible to staff only (admin "Reviews" tab).
import mongoose, { Schema, Document } from "mongoose";

export interface IReview extends Document {
  name: string;
  rating: number; // overall, 1–5
  food?: number;
  service?: number;
  atmosphere?: number;
  message?: string;
  /** Optional phone (E.164) or email, if the guest wants a reply. */
  contact?: string;
  contactType?: "phone" | "email";
  read: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const star = { type: Number, min: 1, max: 5 };

const ReviewSchema = new Schema<IReview>(
  {
    name: { type: String, required: true, trim: true },
    rating: { ...star, required: true },
    food: star,
    service: star,
    atmosphere: star,
    message: { type: String, trim: true },
    contact: { type: String, trim: true },
    contactType: { type: String, enum: ["phone", "email"] },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ReviewSchema.index({ createdAt: -1 });
ReviewSchema.index({ rating: 1, createdAt: -1 });

export default mongoose.models.Review || mongoose.model<IReview>("Review", ReviewSchema);
