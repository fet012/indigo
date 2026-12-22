// app/api/admin/reviews/[id]/route.ts
// Staff-only. PATCH { read: boolean } marks a review read or unread.
import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import dbConnect from "@/lib/db";
import Review from "@/models/Review";
import { getSession } from "@/lib/auth";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!isValidObjectId(params.id)) return NextResponse.json({ message: "Not found" }, { status: 404 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
  if (typeof body?.read !== "boolean") return NextResponse.json({ message: "Invalid request." }, { status: 400 });

  try {
    await dbConnect();
    const updated = await Review.findByIdAndUpdate(params.id, { $set: { read: body.read } }, { new: true }).select("read").lean();
    if (!updated) return NextResponse.json({ message: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true, read: body.read });
  } catch (err) {
    console.error("Review read toggle failed:", err);
    return NextResponse.json({ message: "Something went wrong." }, { status: 500 });
  }
}
