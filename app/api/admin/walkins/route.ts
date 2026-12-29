// app/api/admin/walkins/route.ts
// Staff-only. GET returns walk-ins as JSON, or as an Excel download with ?format=xlsx.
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
import { welcomeRewardStatus, birthdayRewardStatus } from "@/lib/rewards";
import { formatGuestCode } from "@/lib/guestCode";
import { xlsxResponse, type XlsxColumn } from "@/lib/xlsx";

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

  // Repeat-customer info: every walk-in time per email (for the total and for "3rd visit"),
  // plus whether they've ever booked.
  const emails = Array.from(new Set(walkIns.map((w) => w.email)));
  const [visitTimes, guests] = await Promise.all([
    WalkIn.aggregate([
      { $match: { venue: VENUE, email: { $in: emails } } },
      { $group: { _id: "$email", times: { $push: "$createdAt" } } },
    ]),
    Guest.find({ email: { $in: emails } }).select("email lastBookingAt birthday emailOptOut welcomeRewardUnlockedAt welcomeRewardValidUntil birthdayReward rewardsClaimed guestCode").lean(),
  ]);
  const timesByEmail = new Map<string, number[]>(
    visitTimes.map((v: any) => [v._id, v.times.map((t: Date) => new Date(t).getTime())])
  );
  const guestByEmail = new Map<string, any>((guests as any[]).map((g) => [g.email, g]));

  const rows = walkIns.map((w) => {
    const times = timesByEmail.get(w.email) ?? [];
    const visits = Math.max(times.length, 1);
    // Which visit this check-in was for the guest: 1st, 2nd, 3rd…
    const visitNumber = Math.max(times.filter((t) => t <= new Date(w.createdAt).getTime()).length, 1);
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
      visitNumber,
      hasBooked,
      customerType,
      consentAt: w.consentAt,
      birthday: formatBirthday(g?.birthday ?? w.birthday),
      unsubscribed: !!g?.emailOptOut,
      reward: welcomeRewardStatus(g),
      rewardValidUntil: g?.welcomeRewardValidUntil,
      guestCode: g?.guestCode ? formatGuestCode(g.guestCode) : undefined,
      guestId: g?._id ? String(g._id) : undefined,
      birthdayReward: birthdayRewardStatus(g),
    };
  });

  const filtered = type === "all" ? rows : rows.filter((r) => r.customerType === type);

  if (format === "xlsx") {
    if (filtered.length === 0) {
      return NextResponse.json({ code: "NO_MATCH", message: "No walk-ins match these filters." }, { status: 404 });
    }
    try {
      return await exportResponse(filtered, range);
    } catch (err) {
      console.error("[admin] walk-ins export failed:", err);
      return NextResponse.json({ message: "Export failed. Please try again." }, { status: 500 });
    }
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

function lagos(date: Date, opts: Intl.DateTimeFormatOptions) {
  return new Date(date).toLocaleString("en-GB", { timeZone: "Africa/Lagos", ...opts });
}

const COLUMNS: XlsxColumn[] = [
  { header: "Date", key: "date", width: 12, text: true },
  { header: "Time", key: "time", width: 8, text: true },
  { header: "First Name", key: "firstName", width: 16 },
  { header: "Last Name", key: "lastName", width: 16 },
  { header: "Email", key: "email", width: 32 },
  { header: "Phone", key: "phone", width: 18, text: true },
  { header: "Guest ID", key: "guestCode", width: 20, text: true },
  { header: "Total Visits", key: "visits", width: 12 },
  { header: "Customer Type", key: "customerType", width: 15 },
  { header: "Has Reserved Before", key: "hasBooked", width: 21 },
  { header: "Consent Given At", key: "consentAt", width: 19, text: true },
  { header: "Birthday", key: "birthday", width: 14, text: true },
  { header: "Unsubscribed", key: "unsubscribed", width: 14 },
  { header: "Welcome Reward", key: "reward", width: 17 },
  { header: "Welcome Reward Expires", key: "rewardExpires", width: 24, text: true },
];

function exportResponse(rows: any[], range: string) {
  // YYYY-MM-DD, like the reservations export, so sorting the column in Excel sorts by date.
  const day = (d: Date) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
  const time = (d: Date) => lagos(d, { hour: "2-digit", minute: "2-digit" });
  return xlsxResponse({
    sheetName: "Walk-ins",
    filename: `indigo-walkins-${range}-${day(new Date())}.xlsx`,
    columns: COLUMNS,
    rows: rows.map((r) => ({
      date: day(r.createdAt),
      time: time(r.createdAt),
      firstName: r.firstName,
      lastName: r.lastName,
      email: r.email,
      phone: r.phone,
      guestCode: r.guestCode ?? "",
      visits: r.visits,
      customerType: r.customerType === "new" ? "New" : "Returning",
      hasBooked: r.hasBooked ? "Yes" : "No",
      consentAt: `${day(r.consentAt)} ${time(r.consentAt)}`,
      birthday: r.birthday ?? "",
      unsubscribed: r.unsubscribed ? "Yes" : "No",
      reward: r.reward === "unclaimed" ? "Unclaimed" : r.reward === "redeemed" ? "Redeemed" : r.reward === "expired" ? "Expired" : "",
      rewardExpires: r.rewardValidUntil ? day(r.rewardValidUntil) : "",
    })),
  });
}
