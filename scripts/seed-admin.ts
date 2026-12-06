import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI!);
  const StaffUser = (await import("../models/StaffUser")).default;

  const email = process.env.ADMIN_SEED_EMAIL || "admin@fortysgroup.com";
  const password = process.env.ADMIN_SEED_PASSWORD || "changeme";

  const exists = await StaffUser.findOne({ email });
  if (exists) {
    console.log("Admin already exists:", email);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await StaffUser.create({ email, passwordHash, role: "admin" });
  console.log("✅ Admin created:", email);
  process.exit(0);
}
seed().catch(e => { console.error(e); process.exit(1); });