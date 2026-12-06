import mongoose, { Schema, Document } from "mongoose";

export interface IStaffUser extends Document {
  email: string;
  passwordHash: string;
  role: "admin" | "host";
  lastLoginAt?: Date;
}

const StaffUserSchema = new Schema<IStaffUser>({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["admin", "host"], default: "host" },
  lastLoginAt: Date,
}, { timestamps: true });

export default mongoose.models.StaffUser || mongoose.model<IStaffUser>("StaffUser", StaffUserSchema);