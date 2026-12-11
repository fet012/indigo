"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@/lib/auth";
import type { AdminBooking } from "@/lib/adminBookings";
import ReservationsPanel from "@/components/admin/ReservationsPanel";
import WalkInsPanel from "@/components/admin/WalkInsPanel";
import { admin } from "@/lib/adminUi";

type View = "reservations" | "walkins";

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

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <div className="min-h-screen bg-gray-100 font-admin text-black">
      <header className="border-b border-gray-300 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <span className="text-lg font-bold">Indigo Staff</span>
          <nav className="flex gap-1">
            <button onClick={() => setView("reservations")} className={admin.tab(view === "reservations")}>Reservations</button>
            <button onClick={() => setView("walkins")} className={admin.tab(view === "walkins")}>Walk-ins</button>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm font-medium text-gray-800 sm:inline">{user.email}</span>
            <button onClick={logout} className={admin.btnOutline}>Log out</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 md:p-6">
        {/* Both stay mounted so switching tabs keeps their data and filters. */}
        <div hidden={view !== "reservations"}>
          <ReservationsPanel today={today} initialBookings={initialBookings} />
        </div>
        <div hidden={view !== "walkins"}>
          <WalkInsPanel />
        </div>
      </main>
    </div>
  );
}
