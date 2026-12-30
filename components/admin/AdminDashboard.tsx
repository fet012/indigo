"use client";
import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { Session } from "@/lib/auth";
import type { AdminBooking } from "@/lib/adminBookings";
import ReservationsPanel from "@/components/admin/ReservationsPanel";
import WalkInsPanel from "@/components/admin/WalkInsPanel";
import WifiPanel from "@/components/admin/WifiPanel";
import { FeedbackProvider } from "@/components/admin/Feedback";
import { admin } from "@/lib/adminUi";

type View = "reservations" | "walkins" | "wifi";

const TABS: { key: View; label: string; icon: string }[] = [
  { key: "reservations", label: "Reservations", icon: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" },
  { key: "walkins", label: "Walk-ins", icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" },
  { key: "wifi", label: "Wi-Fi", icon: "M2.5 9a14 14 0 0119 0M5.5 12.5a9.5 9.5 0 0113 0M8.5 16a5 5 0 017 0M12 19.5h.01" },
];
const LOGOUT = "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1";

const Icon = ({ d }: { d: string }) => (
  <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={d} />
  </svg>
);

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
  // A tab loads its data the first time it is opened, not with the page.
  const [opened, setOpened] = useState<Set<View>>(new Set<View>(["reservations"]));
  const selectView = (key: View) => { setView(key); setOpened((o) => new Set(o).add(key)); };

  // Opening a walk-in guest from the search bar: remounts the tab showing just their check-ins.
  const [walkInSearch, setWalkInSearch] = useState({ email: "", n: 0 });
  const openWalkIns = (email: string) => { setWalkInSearch((w) => ({ email, n: w.n + 1 })); selectView("walkins"); };

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <FeedbackProvider>
      <div className="min-h-dvh bg-white font-admin text-gray-950 md:flex">
        {/* Sidebar on desktop. On phones, a header: the logo row (72px) scrolls away and the tabs stay on screen. */}
        <header className={`${admin.ringDark} sticky -top-[72px] z-40 bg-night text-plaster md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:overflow-y-auto`}>
          <div className="flex h-[72px] items-center gap-4 px-4 md:hidden">
            <Image src="/images/logo-white-mark.svg" alt="Indigo by Fortys" width={25} height={50} priority />
            <p className="min-w-0 flex-1 truncate text-right text-sm font-medium">{user.email}</p>
            <button onClick={logout} className="h-11 shrink-0 text-sm font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">Log out</button>
          </div>
          <div className="hidden px-7 pb-8 pt-7 md:block">
            <Image src="/images/logo-white.svg" alt="Indigo by Fortys" width={62} height={140} priority />
            <p className="mt-4 text-sm font-medium">Service Desk</p>
          </div>

          <nav aria-label="Dashboard" className="flex flex-wrap gap-1 px-2 pb-2 md:flex-col md:flex-nowrap md:px-3 md:pb-0">
            {TABS.map((t) => (
              <button key={t.key} onClick={() => selectView(t.key)} aria-current={view === t.key ? "page" : undefined} className={admin.navItem(view === t.key)}>
                <Icon d={t.icon} />
                {t.label}
              </button>
            ))}
          </nav>

          <div className="mt-auto hidden px-3 pb-5 pt-6 md:block">
            <p className="px-4 text-sm font-medium">Logged in as</p>
            <p className="truncate px-4 text-sm font-semibold text-white" title={user.email}>{user.email}</p>
            <button onClick={logout} className={`${admin.navItem(false)} mt-2`}>
              <Icon d={LOGOUT} />
              Log out
            </button>
          </div>
        </header>

        <main className={`${admin.ringLight} ${admin.clearTabs} w-full min-w-0 flex-1`}>
          <div className="mx-auto max-w-7xl px-4 pb-16 pt-5 md:px-8 md:pt-8">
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
    </FeedbackProvider>
  );
}
