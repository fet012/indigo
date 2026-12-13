// app/admin/layout.tsx — keeps the staff dashboard and its login page out of search results.
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Staff | Indigo by Fortys",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
