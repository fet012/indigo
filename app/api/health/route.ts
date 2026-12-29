// GET /api/health — keeps the app awake. cPanel (Passenger) stops a Node app after 2 to 3 idle
// minutes, and the next visitor then waits several seconds for it to start and reconnect to MongoDB.
// Hit this every minute (asleep after 3 idle minutes, measured 29 Dec 2026) from cron-job.org or a cPanel cron:
//   * * * * * curl -s -o /dev/null https://indigobyfortys.com/api/health
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { connection } = await dbConnect();
    await connection.db!.command({ ping: 1 });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[health] MongoDB ping failed:", err);
    return NextResponse.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
