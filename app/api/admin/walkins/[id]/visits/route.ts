// app/api/admin/walkins/[id]/visits/route.ts
// Staff-only. GET lists every QR check-in by the guest behind this walk-in, newest first,
// for the "Visit history" window in the Walk-ins tab. Read from the WalkIn collection
// (one document per visit), so visits from before Guest.visitHistory existed are included.
import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/db";
import WalkIn from "@/models/WalkIn";
import { getSession } from "@/lib/auth";

const MAX_VISITS = 500;

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!isValidObjectId(params.id)) return NextResponse.json({ message: "Walk-in not found." }, { status: 404 });

  await dbConnect();
  const walkIn: any = await WalkIn.findById(params.id).select("venue email firstName lastName").lean();
  if (!walkIn) return NextResponse.json({ message: "Walk-in not found." }, { status: 404 });

  const visits: any[] = await WalkIn.find({ venue: walkIn.venue, email: walkIn.email }) // uses the { venue, email } index
    .sort({ createdAt: -1 })
    .limit(MAX_VISITS)
    .select("venue createdAt")
    .lean();

  return NextResponse.json({
    name: `${walkIn.firstName} ${walkIn.lastName}`,
    email: walkIn.email,
    visits: visits.map((v) => ({ venue: v.venue, visitedAt: v.createdAt })),
  });
}
