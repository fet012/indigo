// app/api/admin/walkins/[id]/redeem/route.ts
// Staff-only. PATCH marks the guest's welcome appetizer as claimed. The update only
// matches while the reward is unclaimed and hasn't expired, so it can never be redeemed twice or late.
import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/db";
import WalkIn from "@/models/WalkIn";
import Guest from "@/models/Guest";
import { getSession } from "@/lib/auth";
import { WELCOME_REWARD, formatRewardDate, welcomeRewardStatus } from "@/lib/rewards";

export async function PATCH(_req: Request, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!isValidObjectId(params.id)) return NextResponse.json({ message: "Walk-in not found." }, { status: 404 });

  await dbConnect();
  const walkIn: any = await WalkIn.findById(params.id).select("email").lean();
  if (!walkIn) return NextResponse.json({ message: "Walk-in not found." }, { status: 404 });

  const now = new Date();
  const result = await Guest.updateOne(
    {
      email: walkIn.email,
      welcomeRewardUnlockedAt: { $exists: true },
      // null also matches cards with no expiry date (issued before expiry dates existed)
      $or: [{ welcomeRewardValidUntil: null }, { welcomeRewardValidUntil: { $gte: now } }],
      "rewardsClaimed.type": { $ne: WELCOME_REWARD },
    },
    {
      $push: {
        rewardsClaimed: { type: WELCOME_REWARD, claimedAt: now, claimedBy: session.email, walkInId: walkIn._id },
      },
    }
  );

  if (result.modifiedCount === 0) {
    const guest: any = await Guest.findOne({ email: walkIn.email })
      .select("welcomeRewardUnlockedAt welcomeRewardValidUntil rewardsClaimed")
      .lean();
    const reward = welcomeRewardStatus(guest, now);
    return NextResponse.json(
      {
        code: "NOT_REDEEMABLE",
        reward, // so the dashboard shows the right status
        message:
          reward === "expired"
            ? `This welcome appetizer expired on ${formatRewardDate(guest.welcomeRewardValidUntil)} and can't be redeemed.`
            : "This guest's appetizer has already been redeemed, or they don't have one.",
      },
      { status: 409 }
    );
  }
  return NextResponse.json({ success: true });
}
