// app/api/admin/guests/[id]/birthday-reward/route.ts
// Staff-only. PATCH redeems the guest's birthday appetizer. The update only matches while this
// year's reward is still valid and unclaimed, so it can never be redeemed twice.
import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/db";
import Guest from "@/models/Guest";
import { getSession } from "@/lib/auth";
import { BIRTHDAY_REWARD } from "@/lib/rewards";

export async function PATCH(_req: Request, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!isValidObjectId(params.id)) return NextResponse.json({ message: "Guest not found." }, { status: 404 });

  await dbConnect();
  const guest: any = await Guest.findById(params.id).select("birthdayReward").lean();
  const year = guest?.birthdayReward?.year;
  if (!year) {
    return NextResponse.json({ code: "NOT_REDEEMABLE", message: "This guest has no birthday appetizer." }, { status: 409 });
  }

  const now = new Date();
  const result = await Guest.updateOne(
    {
      _id: params.id,
      "birthdayReward.year": year,
      "birthdayReward.validUntil": { $gte: now },
      rewardsClaimed: { $not: { $elemMatch: { type: BIRTHDAY_REWARD, year } } },
    },
    { $push: { rewardsClaimed: { type: BIRTHDAY_REWARD, year, claimedAt: now, claimedBy: session.email } } }
  );

  if (result.modifiedCount === 0) {
    return NextResponse.json(
      { code: "NOT_REDEEMABLE", message: "This birthday appetizer has already been redeemed, or it has expired." },
      { status: 409 }
    );
  }
  return NextResponse.json({ success: true });
}
