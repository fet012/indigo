// Create the first staff admin, or reset an existing account's password.
//   npm run seed:admin            create ADMIN_SEED_EMAIL with ADMIN_SEED_PASSWORD if it doesn't exist
//   npm run seed:admin -- --reset also set the password of an existing account to ADMIN_SEED_PASSWORD
// Uses MONGODB_URI from .env.local: make sure it's the same database your live site uses.
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI!);
  const StaffUser = (await import("../models/StaffUser")).default;
  console.log(`Database: ${mongoose.connection.name}`);

  const email = (process.env.ADMIN_SEED_EMAIL || "admin@fortysgroup.com").trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD || "changeme";
  const reset = process.argv.includes("--reset");

  const exists = await StaffUser.findOne({ email });
  if (exists && !reset) {
    console.log(`Admin already exists: ${email}. Run with --reset to set its password to ADMIN_SEED_PASSWORD.`);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  if (exists) {
    exists.passwordHash = passwordHash;
    await exists.save();
    console.log("✅ Password reset for:", email);
  } else {
    await StaffUser.create({ email, passwordHash, role: "admin" });
    console.log("✅ Admin created:", email);
  }
  process.exit(0);
}
seed().catch(e => { console.error(e); process.exit(1); });
