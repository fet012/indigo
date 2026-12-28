// app/api/admin/suggest/route.ts
// Staff-only. GET ?q=falo → up to 8 guests for the search bar, by name, phone, email, Guest ID or
// reservation reference. Includes guests who have only walked in.
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { suggestGuests } from "@/lib/adminBookings";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  try {
    const q = new URL(req.url).searchParams.get("q") || "";
    return NextResponse.json({ suggestions: await suggestGuests(q) }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[admin] suggestions failed:", err);
    return NextResponse.json({ message: "Search failed." }, { status: 500 });
  }
}
