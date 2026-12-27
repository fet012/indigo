// lib/guestCodeStore.ts (server only) — assigns Guest IDs (see lib/guestCode.ts).
import crypto from "crypto";
import Guest from "@/models/Guest";
import { guestCodeCandidates } from "@/lib/guestCode";

let uniqueIndex: Promise<unknown> | null = null;

/** The index that makes IDs unique must exist before the first one is given out (one quick check per process). */
function uniqueIndexReady() {
  uniqueIndex ??= Guest.collection.createIndex({ guestCode: 1 }, { unique: true, sparse: true }).catch((err) => {
    uniqueIndex = null; // try again next time
    throw err;
  });
  return uniqueIndex;
}

/**
 * The guest's ID, assigning one first if they don't have it yet. An ID never changes once set.
 * The unique index on Guest.guestCode decides who gets an ID, so simultaneous check-ins are safe.
 */
export async function ensureGuestCode(guest: { _id: unknown; firstName: string; phone: string; guestCode?: string }): Promise<string> {
  if (guest.guestCode) return guest.guestCode;
  await uniqueIndexReady();
  const candidates = guestCodeCandidates(guest.firstName, guest.phone);
  // Only needed if someone with the same name and the same full number exists (one person, many emails).
  const base = candidates[candidates.length - 1] ?? "GUEST";
  for (let i = 0; i < 5; i++) candidates.push(base + crypto.randomInt(1000, 10000));

  for (const code of candidates) {
    try {
      const res = await Guest.updateOne({ _id: guest._id, guestCode: { $exists: false } }, { $set: { guestCode: code } });
      if (res.modifiedCount === 1) return code;
      // Another request assigned one first: use that.
      const current: any = await Guest.findById(guest._id).select("guestCode").lean();
      if (current?.guestCode) return current.guestCode;
      throw new Error("Guest not found while assigning a guest ID");
    } catch (err: any) {
      if (err?.code !== 11000) throw err; // another guest has this ID: use more digits
    }
  }
  throw new Error("Could not assign a guest ID");
}
