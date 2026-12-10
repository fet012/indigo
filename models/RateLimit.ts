// models/RateLimit.ts
// Fixed-window counters for public endpoints. Stored in MongoDB because in-memory
// counters don't survive across Vercel serverless instances. Documents expire via TTL.
import mongoose, { Schema } from "mongoose";

const RateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});

RateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.RateLimit || mongoose.model("RateLimit", RateLimitSchema);
