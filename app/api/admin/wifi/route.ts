// app/api/admin/wifi/route.ts
// Staff-only. GET lists Wi-Fi sign-ups, newest first, as JSON or as a CSV download (?format=csv).
// Optional q = search on name, email, phone.
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import WifiSignup from "@/models/WifiSignup";
import { getSession } from "@/lib/auth";
import { toCsv } from "@/lib/csv";

const MAX_ROWS = 5000;
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const lagos = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }).format(d);

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().slice(0, 100);
  const filter: Record<string, any> = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ firstName: rx }, { email: rx }, { phone: rx }];
  }

  try {
    await dbConnect();
    const rows: any[] = await WifiSignup.find(filter)
      .select("firstName phone email marketingOptIn createdAt")
      .sort({ createdAt: -1 })
      .limit(MAX_ROWS)
      .lean();

    if (searchParams.get("format") === "csv") {
      const csv = toCsv(
        ["Signed up (Lagos)", "First name", "Phone", "Email", "Marketing opt-in"],
        rows.map((r) => [lagos(new Date(r.createdAt)), r.firstName, r.phone, r.email, r.marketingOptIn ? "Yes" : "No"])
      );
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="indigo-wifi-signups.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json({
      signups: rows.map((r) => ({
        _id: String(r._id),
        firstName: r.firstName,
        phone: r.phone,
        email: r.email,
        marketingOptIn: !!r.marketingOptIn,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    console.error("Admin Wi-Fi list failed:", err);
    return NextResponse.json({ message: "Something went wrong." }, { status: 500 });
  }
}
