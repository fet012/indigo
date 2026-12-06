// models/SlotUsage.ts
import mongoose, { Schema, Document } from "mongoose";

export interface ISlotUsage extends Document {
  date: string; // YYYY-MM-DD
  poolSize: 2 | 4 | 6;
  block: string; // HH:mm (e.g., "18:30")
  count: number;
}

const SlotUsageSchema = new Schema<ISlotUsage>({
  date: { type: String, required: true },
  poolSize: { type: Number, required: true, enum: [2, 4, 6] },
  block: { type: String, required: true },
  count: { type: Number, required: true, default: 0 },
});

// Crucial: This prevents double-booking at the database level by ensuring 
// there is only ever ONE document for a specific date, pool, and 30-min block.
SlotUsageSchema.index({ date: 1, poolSize: 1, block: 1 }, { unique: true });

export default mongoose.models.SlotUsage || mongoose.model<ISlotUsage>("SlotUsage", SlotUsageSchema);