// app/api/admin/rewards/route.ts
// Staff-only. GET ?code=NGOZI-2222 finds the guest with that Guest ID and the rewards they can claim.
// Redeeming uses the existing routes (walkins/[id]/redeem and guests/[id]/birthday-reward).
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Guest from "@/models/Guest";
import WalkIn from "@/models/WalkIn";
import { getSession } from "@/lib/auth";
import { parseGuestCode } from "@/lib/guestCode";
import { birthdayRewardStatus, welcomeRewardStatus } from "@/lib/rewards";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const code = parseGuestCode(new URL(req.url).searchParams.get("code") || "");
  if (!code) return NextResponse.json({ message: "Type the first name and the last 4 digits of the phone number, like NGOZI-2222." }, { status: 400 });

  try {
    await dbConnect();
    const guest: any = await Guest.findOne({ guestCode: code })
      .select("firstName lastName email phone guestCode welcomeRewardUnlockedAt welcomeRewardValidUntil birthdayReward rewardsClaimed")
      .lean();
    if (!guest) return NextResponse.json({ message: "No guest has this ID. Check the spelling of the name, or find them by phone in the list below." }, { status: 404 });
    // The welcome appetizer is redeemed against a check-in, so staff can see where it came from.
    const walkIn: any = await WalkIn.findOne({ venue: "indigo", email: guest.email }).sort({ createdAt: -1 }).select("_id").lean();

    return NextResponse.json({
      guestId: String(guest._id),
      walkInId: walkIn ? String(walkIn._id) : undefined,
      guestCode: guest.guestCode,
      name: `${guest.firstName} ${guest.lastName}`,
      email: guest.email,
      phone: guest.phone,
      reward: welcomeRewardStatus(guest),
      rewardValidUntil: guest.welcomeRewardValidUntil,
      birthdayReward: birthdayRewardStatus(guest),
    });
  } catch (err) {
    console.error("[admin] Guest ID lookup failed:", err);
    return NextResponse.json({ message: "Something went wrong. Please try again." }, { status: 500 });
  }
}
