"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Session } from "@/lib/auth";
import WalkInsPanel from "@/components/admin/WalkInsPanel";

type View = "reservations" | "walkins";

type Booking = {
  _id: string;
  reference: string;
  partySize: number;
  time: string;
  status: string;
  occasion?: string;
  guest: { title?: string; firstName: string; lastName: string; phone: string; email: string };
  specialRequests?: string;
};

export default function AdminDashboard({ user }: { user: Session }) {
  const router = useRouter();
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [view, setView] = useState<View>("reservations");

  const navItem = (key: View) =>
    `flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-sm w-full transition ${view === key ? "bg-indigo-50 text-[#4C01A0]" : "text-gray-600 hover:bg-gray-50"}`;
  const selectView = (key: View) => { setView(key); setIsSidebarOpen(false); };

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/admin/bookings?date=${date}`);
    const data = await res.json();
    setBookings(data.bookings || []);
    setLoading(false);
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
useEffect(() => { load(); }, [date]);

  async function updateStatus(id: string, status: string) {
    // Optimistic UI update
    setBookings(prev => prev.map(b => b._id === id ? { ...b, status } : b));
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

  const totalCovers = bookings.reduce((a, b) => a + (b.status !== "cancelled" ? b.partySize : 0), 0);

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex">
      
      {/* MOBILE HEADER */}
      <div className="md:hidden fixed top-0 w-full bg-white border-b border-gray-200 p-4 flex justify-between items-center z-50">
        <h1 className="font-display text-xl font-semibold text-[#2D014F]">Indigo</h1>
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="text-gray-500 hover:text-black">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
        </button>
      </div>

      {/* SIDEBAR */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:static md:block`}>
        <div className="p-6 border-b border-gray-200 hidden md:block">
          <h1 className="font-display text-2xl font-semibold text-[#2D014F]">Indigo</h1>
          <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">Service Desk</p>
        </div>
        <nav className="p-4 space-y-2 mt-16 md:mt-0">
          <button onClick={() => selectView("reservations")} className={navItem("reservations")}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
            Reservations
          </button>
          <button onClick={() => selectView("walkins")} className={navItem("walkins")}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
            Walk-ins
          </button>
        </nav>
        <div className="absolute bottom-0 w-full p-4 border-t border-gray-200">
          <div className="px-4 py-2 mb-2">
            <p className="text-xs text-gray-500">Logged in as</p>
            <p className="text-sm font-medium text-gray-900 truncate">{user.email}</p>
          </div>
          <button onClick={logout} className="flex items-center gap-3 px-4 py-2 text-gray-500 hover:text-red-600 rounded-lg font-medium text-sm w-full transition">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            Log out
          </button>
        </div>
      </aside>

      {/* OVERLAY FOR MOBILE SIDEBAR */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/20 z-30 md:hidden" onClick={() => setIsSidebarOpen(false)}></div>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1 md:ml-64 w-full pt-16 md:pt-0">
        <div className="p-4 md:p-8 max-w-7xl mx-auto">
          {view === "walkins" ? <WalkInsPanel /> : (<>

          {/* HEADER SECTION */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-3xl font-semibold text-gray-900">Reservations</h2>
              <p className="text-sm text-gray-500 mt-1">Manage and track today service.</p>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-sm">
                <span className="text-sm font-medium text-gray-500">Date:</span>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="border-none bg-transparent outline-none text-sm font-medium text-gray-900 cursor-pointer" />
              </div>
              <a href="/api/admin/export" className="bg-[#4C01A0] text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-[#3A0180] transition shadow-sm flex items-center gap-2 w-full sm:w-auto justify-center">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                Export CSV
              </a>
            </div>
          </div>

          {/* STATS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">Total Bookings</p>
              <p className="text-3xl font-display font-semibold text-gray-900 mt-2">{bookings.length}</p>
            </div>
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">Expected Covers</p>
              <p className="text-3xl font-display font-semibold text-gray-900 mt-2">{totalCovers}</p>
            </div>
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">Current View</p>
              <p className="text-xl font-medium text-gray-900 mt-2">{date}</p>
            </div>
          </div>

          {/* TABLE */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                    <th className="p-4 font-semibold">Time</th>
                    <th className="p-4 font-semibold">Guest</th>
                    <th className="p-4 font-semibold hidden md:table-cell">Contact</th>
                    <th className="p-4 font-semibold hidden lg:table-cell">Notes</th>
                    <th className="p-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 text-sm">
                  {loading ? (
                    <tr><td colSpan={5} className="p-8 text-center text-gray-500">Loading reservations...</td></tr>
                  ) : bookings.length === 0 ? (
                    <tr><td colSpan={5} className="p-8 text-center text-gray-500">No reservations found for this date.</td></tr>
                  ) : (
                    bookings.sort((a, b) => a.time.localeCompare(b.time)).map((b) => (
                      <tr key={b._id} className={`hover:bg-gray-50 transition ${b.status === 'cancelled' ? 'opacity-50' : ''}`}>
                        <td className="p-4 font-semibold text-gray-900">{b.time}</td>
                        <td className="p-4">
                          <p className="font-medium text-gray-900">{b.guest.title} {b.guest.firstName} {b.guest.lastName}</p>
                          <p className="text-xs text-gray-500">{b.partySize} Guests {b.occasion ? `· ${b.occasion}` : ''}</p>
                        </td>
                        <td className="p-4 hidden md:table-cell">
                          <p className="text-xs text-gray-900">{b.guest.phone}</p>
                          <p className="text-xs text-gray-500 truncate max-w-[150px]">{b.guest.email}</p>
                          <p className="text-[10px] text-gray-400 mt-1 font-mono">{b.reference}</p>
                        </td>
                        <td className="p-4 hidden lg:table-cell">
                          {b.specialRequests ? (
                            <p className="text-xs text-[#4C01A0] bg-indigo-50 inline-block px-2 py-1 rounded max-w-[200px] truncate">{b.specialRequests}</p>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="p-4">
                          <select 
                            value={b.status}
                            onChange={(e) => updateStatus(b._id, e.target.value)}
                            className={`border border-gray-200 rounded-lg p-2 text-xs font-medium bg-white focus:ring-2 focus:ring-[#4C01A0] outline-none cursor-pointer ${
                              b.status === 'confirmed' ? 'text-green-700' : 
                              b.status === 'seated' ? 'text-indigo-700' : 
                              b.status === 'cancelled' ? 'text-red-700' : 
                              b.status === 'no_show' ? 'text-amber-700' : 'text-gray-700'
                            }`}
                          >
                            <option value="confirmed">Confirmed</option>
                            <option value="seated">Seated</option>
                            <option value="completed">Completed</option>
                            <option value="no_show">No Show</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          </>)}
        </div>
      </main>
    </div>
  );
}