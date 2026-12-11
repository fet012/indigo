// app/api/admin/walkins/[id]/redeem/route.ts
// Staff-only. PATCH marks the guest's welcome appetizer as claimed. The update only
// matches while the reward is unclaimed, so it can never be redeemed twice.
import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/db";
import WalkIn from "@/models/WalkIn";
import Guest from "@/models/Guest";
import { getSession } from "@/lib/auth";
import { WELCOME_REWARD } from "@/lib/rewards";

export async function PATCH(_req: Request, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!isValidObjectId(params.id)) return NextResponse.json({ message: "Walk-in not found." }, { status: 404 });

  await dbConnect();
  const walkIn: any = await WalkIn.findById(params.id).select("email").lean();
  if (!walkIn) return NextResponse.json({ message: "Walk-in not found." }, { status: 404 });

  const result = await Guest.updateOne(
    {
      email: walkIn.email,
      welcomeRewardUnlockedAt: { $exists: true },
      "rewardsClaimed.type": { $ne: WELCOME_REWARD },
    },
    {
      $push: {
        rewardsClaimed: { type: WELCOME_REWARD, claimedAt: new Date(), claimedBy: session.email, walkInId: walkIn._id },
      },
    }
  );

  if (result.modifiedCount === 0) {
    return NextResponse.json(
      { code: "NOT_REDEEMABLE", message: "This guest's appetizer has already been redeemed, or they don't have one." },
      { status: 409 }
    );
  }
  return NextResponse.json({ success: true });
}
