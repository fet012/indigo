// app/api/admin/reviews/route.ts
// Staff-only. GET lists reviews newest first, as JSON or CSV (?format=csv).
// ?stars=1..5 filters by overall rating. The average, total and unread count cover all reviews.
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Review from "@/models/Review";
import { getSession } from "@/lib/auth";
import { toCsv } from "@/lib/csv";

const MAX_ROWS = 5000;
const lagos = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }).format(d);

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const starsParam = Number(searchParams.get("stars"));
  const stars = Number.isInteger(starsParam) && starsParam >= 1 && starsParam <= 5 ? starsParam : null;
  const filter: Record<string, any> = stars ? { rating: stars } : {};

  try {
    await dbConnect();
    const rows: any[] = await Review.find(filter).sort({ createdAt: -1 }).limit(MAX_ROWS).lean();

    if (searchParams.get("format") === "csv") {
      const csv = toCsv(
        ["Received (Lagos)", "Name", "Overall", "Food", "Service", "Atmosphere", "Message", "Contact", "Read"],
        rows.map((r) => [
          lagos(new Date(r.createdAt)), r.name, r.rating, r.food ?? "", r.service ?? "", r.atmosphere ?? "",
          r.message ?? "", r.contact ?? "", r.read ? "Yes" : "No",
        ])
      );
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="indigo-reviews${stars ? `-${stars}-star` : ""}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const [summary] = await Review.aggregate([
      { $group: { _id: null, average: { $avg: "$rating" }, total: { $sum: 1 }, unread: { $sum: { $cond: ["$read", 0, 1] } } } },
    ]);

    return NextResponse.json({
      average: summary ? Math.round(summary.average * 10) / 10 : null,
      total: summary?.total ?? 0,
      unread: summary?.unread ?? 0,
      reviews: rows.map((r) => ({
        _id: String(r._id),
        name: r.name,
        rating: r.rating,
        food: r.food ?? null,
        service: r.service ?? null,
        atmosphere: r.atmosphere ?? null,
        message: r.message ?? "",
        contact: r.contact ?? "",
        contactType: r.contactType ?? null,
        read: !!r.read,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    console.error("Admin reviews list failed:", err);
    return NextResponse.json({ message: "Something went wrong." }, { status: 500 });
  }
}
