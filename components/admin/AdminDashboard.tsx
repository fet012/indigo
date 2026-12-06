"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Session } from "@/lib/auth";

type Booking = {
  _id: string;
  reference: string;
  partySize: number;
  time: string;
  status: string;
  guest: { firstName: string; lastName: string; phone: string; email: string };
  specialRequests?: string;
};

export default function AdminDashboard({ user }: { user: Session }) {
  const router = useRouter();
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/admin/bookings?date=${date}`);
    const data = await res.json();
    setBookings(data.bookings || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, [date]);

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  }

  const statusColor: Record<string, string> = {
    confirmed: "bg-green-100 text-green-700",
    seated: "bg-indigo-100 text-indigo-700",
    completed: "bg-gray-100 text-gray-700",
    cancelled: "bg-red-100 text-red-700",
    no_show: "bg-amber-100 text-amber-700",
  };

  return (
    <div className="min-h-screen bg-cream">
      <header className="bg-indigo-900 text-white p-4 flex items-center justify-between">
        <h1 className="font-display text-2xl">Indigo · Service Dashboard</h1>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-lavender-300">{user.email}</span>
          <button onClick={logout} className="bg-white/10 px-3 py-1 rounded hover:bg-white/20">Log out</button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-6 flex items-center gap-4">
          <label className="font-medium">Date:</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className="border border-line rounded-input p-2 bg-white" />
          <div className="ml-auto text-sm text-muted">
            {bookings.length} bookings · {bookings.reduce((a, b) => a + b.partySize, 0)} covers
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 text-muted">Loading…</div>
        ) : bookings.length === 0 ? (
          <div className="bg-surface rounded-card shadow-soft p-12 text-center text-muted">No bookings for this day.</div>
        ) : (
          <div className="bg-surface rounded-card shadow-soft overflow-hidden">
            {bookings.sort((a, b) => a.time.localeCompare(b.time)).map(b => (
              <div key={b._id} className="p-4 border-b border-line last:border-0 flex flex-wrap items-center gap-4">
                <div className="w-20 font-mono text-lg font-bold text-indigo-900">{b.time}</div>
                <div className="flex-1 min-w-[200px]">
                  <div className="font-medium">{b.guest.firstName} {b.guest.lastName} <span className="text-muted text-sm">· {b.partySize} guests</span></div>
                  <div className="text-xs text-muted">{b.reference} · {b.guest.phone}</div>
                  {b.specialRequests && <div className="text-xs text-orchid-600 mt-1">📝 {b.specialRequests}</div>}
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${statusColor[b.status] || "bg-gray-100"}`}>
                  {b.status.replace("_", " ")}
                </span>
                <div className="flex gap-2">
                  <button onClick={() => updateStatus(b._id, "seated")} className="text-xs bg-indigo-500 text-white px-3 py-1 rounded hover:bg-indigo-600">Seated</button>
                  <button onClick={() => updateStatus(b._id, "completed")} className="text-xs bg-gray-200 px-3 py-1 rounded hover:bg-gray-300">Complete</button>
                  <button onClick={() => updateStatus(b._id, "no_show")} className="text-xs bg-amber-100 text-amber-700 px-3 py-1 rounded hover:bg-amber-200">No-show</button>
                  <button onClick={() => updateStatus(b._id, "cancelled")} className="text-xs bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200">Cancel</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}