// app/api/admin/walkins/route.ts
// Staff-only. GET returns walk-ins as JSON, or as a CSV download with ?format=csv.
// Query params:
//   range  today | yesterday | 7d | 30d | all   (default today, Lagos time)
//   type   all | new | returning                 (default all)
//   q      free-text search on name, email, phone
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import WalkIn from "@/models/WalkIn";
import Guest from "@/models/Guest";
import { getSession } from "@/lib/auth";
import { parseRange, rangeBounds } from "@/lib/dateRange";
import { formatBirthday } from "@/lib/birthday";
import { welcomeRewardStatus } from "@/lib/rewards";

const VENUE = "indigo";
const MAX_ROWS = 5000;

type CustomerType = "new" | "returning";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const range = parseRange(searchParams.get("range"));
  const typeParam = searchParams.get("type");
  const type: "all" | CustomerType = typeParam === "new" || typeParam === "returning" ? typeParam : "all";
  const q = (searchParams.get("q") || "").trim().slice(0, 100);
  const format = searchParams.get("format");

  await dbConnect();

  const filter: Record<string, any> = { venue: VENUE };
  const { from, to } = rangeBounds(range);
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = from;
    if (to) filter.createdAt.$lt = to;
  }
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }, { phone: rx }];
  }

  const walkIns: any[] = await WalkIn.find(filter).sort({ createdAt: -1 }).limit(MAX_ROWS).lean();

  // Repeat-customer info: all-time walk-in count per email, plus whether they've ever booked.
  const emails = Array.from(new Set(walkIns.map((w) => w.email)));
  const [visitCounts, guests] = await Promise.all([
    WalkIn.aggregate([
      { $match: { venue: VENUE, email: { $in: emails } } },
      { $group: { _id: "$email", visits: { $sum: 1 } } },
    ]),
    Guest.find({ email: { $in: emails } }).select("email lastBookingAt birthday emailOptOut welcomeRewardUnlockedAt rewardsClaimed").lean(),
  ]);
  const visitsByEmail = new Map<string, number>(visitCounts.map((v: any) => [v._id, v.visits]));
  const guestByEmail = new Map<string, any>((guests as any[]).map((g) => [g.email, g]));

  const rows = walkIns.map((w) => {
    const visits = visitsByEmail.get(w.email) ?? 1;
    const g = guestByEmail.get(w.email);
    const hasBooked = !!g?.lastBookingAt;
    const customerType: CustomerType = visits > 1 || hasBooked ? "returning" : "new";
    return {
      _id: String(w._id),
      createdAt: w.createdAt,
      firstName: w.firstName,
      lastName: w.lastName,
      email: w.email,
      phone: w.phone,
      visits,
      hasBooked,
      customerType,
      consentAt: w.consentAt,
      birthday: formatBirthday(g?.birthday ?? w.birthday),
      unsubscribed: !!g?.emailOptOut,
      reward: welcomeRewardStatus(g),
    };
  });

  const filtered = type === "all" ? rows : rows.filter((r) => r.customerType === type);

  if (format === "csv") {
    return csvResponse(filtered, range);
  }

  return NextResponse.json({
    walkIns: filtered,
    stats: {
      total: rows.length,
      uniqueGuests: emails.length,
      newGuests: new Set(rows.filter((r) => r.customerType === "new").map((r) => r.email)).size,
      returningGuests: new Set(rows.filter((r) => r.customerType === "returning").map((r) => r.email)).size,
    },
    truncated: walkIns.length === MAX_ROWS,
  });
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function csvCell(value: unknown): string {
  let s = value == null ? "" : String(value);
  // Stop spreadsheet apps treating guest-entered text as a formula.
  if (/^[=+\-@\t\r]/.test(s) && !/^\+\d+$/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function lagos(date: Date, opts: Intl.DateTimeFormatOptions) {
  return new Date(date).toLocaleString("en-GB", { timeZone: "Africa/Lagos", ...opts });
}

function csvResponse(rows: any[], range: string) {
  const headers = [
    "Date", "Time", "First Name", "Last Name", "Email", "Phone",
    "Total Visits", "Customer Type", "Has Reserved Before", "Consent Given At",
    "Birthday", "Unsubscribed", "Welcome Reward",
  ];
  const lines = rows.map((r) =>
    [
      lagos(r.createdAt, { year: "numeric", month: "2-digit", day: "2-digit" }),
      lagos(r.createdAt, { hour: "2-digit", minute: "2-digit" }),
      r.firstName,
      r.lastName,
      r.email,
      r.phone,
      r.visits,
      r.customerType === "new" ? "New" : "Returning",
      r.hasBooked ? "Yes" : "No",
      new Date(r.consentAt).toISOString(),
      r.birthday,
      r.unsubscribed ? "Yes" : "No",
      r.reward === "unclaimed" ? "Unclaimed" : r.reward === "redeemed" ? "Redeemed" : "",
    ].map(csvCell).join(",")
  );
  const today = new Date().toISOString().split("T")[0];
  // Leading BOM so Excel opens names with accents correctly.
  return new NextResponse("﻿" + [headers.join(","), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="indigo-walkins-${range}-${today}.csv"`,
    },
  });
}
