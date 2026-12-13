// app/reservations/layout.tsx
// The booking page is a client component, so its route metadata lives here.
// Title, description and share image come from the root layout.
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/reservations" },
};

export default function ReservationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
