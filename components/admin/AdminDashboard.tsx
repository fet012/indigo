"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@/lib/auth";
import type { AdminBooking } from "@/lib/adminBookings";
import ReservationsPanel from "@/components/admin/ReservationsPanel";
import WalkInsPanel from "@/components/admin/WalkInsPanel";
import WifiPanel from "@/components/admin/WifiPanel";
import { admin } from "@/lib/adminUi";

type View = "reservations" | "walkins" | "wifi";

export default function AdminDashboard({
  user,
  today,
  initialBookings,
}: {
  user: Session;
  today: string;
  initialBookings: AdminBooking[] | null;
}) {
  const router = useRouter();
  const [view, setView] = useState<View>("reservations");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  // A tab loads its data the first time it is opened, not with the page.
  const [opened, setOpened] = useState<Set<View>>(new Set<View>(["reservations"]));
  const selectView = (key: View) => { setView(key); setOpened((o) => new Set(o).add(key)); setIsSidebarOpen(false); };

  // Opening a walk-in guest from the search bar: remounts the tab showing just their check-ins.
  const [walkInSearch, setWalkInSearch] = useState({ email: "", n: 0 });
  const openWalkIns = (email: string) => { setWalkInSearch((w) => ({ email, n: w.n + 1 })); selectView("walkins"); };

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <div className="flex min-h-screen bg-[#F8F7FA] font-admin text-gray-950">
      {/* MOBILE HEADER */}
      <div className="fixed top-0 z-50 flex w-full items-center justify-between border-b border-gray-200 bg-white py-2 pl-4 pr-2 md:hidden">
        <h1 className="text-xl font-bold text-[#2D014F]">Indigo</h1>
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-900 transition-colors hover:bg-gray-100" aria-label="Menu" aria-expanded={isSidebarOpen}>
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
      </div>

      {/* SIDEBAR (fixed on mobile, in the page flow on desktop) */}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-gray-200 bg-white transition-[transform,visibility] duration-300 ease-settle motion-reduce:transition-none ${isSidebarOpen ? "translate-x-0" : "invisible -translate-x-full md:visible"} md:sticky md:top-0 md:h-screen md:shrink-0 md:translate-x-0`}>
        <div className="hidden border-b border-gray-200 p-6 md:block">
          <h1 className="text-2xl font-bold text-[#2D014F]">Indigo</h1>
          <p className="mt-0.5 text-sm font-semibold text-gray-800">Service Desk</p>
        </div>
        <nav className="mt-16 space-y-1 p-4 md:mt-0">
          <button onClick={() => selectView("reservations")} aria-current={view === "reservations" ? "page" : undefined} className={admin.navItem(view === "reservations")}>
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            Reservations
          </button>
          <button onClick={() => selectView("walkins")} aria-current={view === "walkins" ? "page" : undefined} className={admin.navItem(view === "walkins")}>
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            Walk-ins
          </button>
          <button onClick={() => selectView("wifi")} aria-current={view === "wifi" ? "page" : undefined} className={admin.navItem(view === "wifi")}>
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.5 9a14 14 0 0119 0M5.5 12.5a9.5 9.5 0 0113 0M8.5 16a5 5 0 017 0M12 19.5h.01" /></svg>
            Wi-Fi
          </button>
        </nav>
        <div className="mt-auto border-t border-gray-200 p-4">
          <div className="mb-2 px-4 py-2">
            <p className="text-xs font-semibold text-gray-800">Logged in as</p>
            <p className="truncate text-sm font-bold text-gray-950">{user.email}</p>
          </div>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-4 py-2 text-sm font-semibold text-gray-900 transition hover:text-red-700">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            Log out
          </button>
        </div>
      </aside>

      {isSidebarOpen && <div className="fixed inset-0 z-30 bg-night/40 motion-safe:animate-fade-in md:hidden" onClick={() => setIsSidebarOpen(false)} />}

      {/* MAIN CONTENT */}
      <main className="w-full min-w-0 flex-1 pt-16 md:pt-0">
        <div className="mx-auto max-w-7xl p-4 md:p-8">
          {/* Opened tabs stay mounted so switching tabs keeps their data and filters. */}
          <div hidden={view !== "reservations"} className="motion-safe:animate-fade-in">
            <ReservationsPanel today={today} initialBookings={initialBookings} onOpenWalkIns={openWalkIns} />
          </div>
          <div hidden={view !== "walkins"} className="motion-safe:animate-fade-in">
            {opened.has("walkins") && <WalkInsPanel key={walkInSearch.n} initialSearch={walkInSearch.email} />}
          </div>
          <div hidden={view !== "wifi"} className="motion-safe:animate-fade-in">
            {opened.has("wifi") && <WifiPanel />}
          </div>
        </div>
      </main>
    </div>
  );
}
