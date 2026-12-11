import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AdminDashboard from "@/components/admin/AdminDashboard";
import { getBookingsForDate, lagosToday } from "@/lib/adminBookings";

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  // Today's reservations are rendered with the page, so there's no loading state on arrival.
  const today = lagosToday();
  const initialBookings = await getBookingsForDate(today).catch(() => null);
  return <AdminDashboard user={session} today={today} initialBookings={initialBookings} />;
}
