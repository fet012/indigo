// app/welcome/page.tsx — QR code destination: /welcome?venue=indigo
import type { Metadata } from "next";
import WalkInForm from "@/components/WalkInForm";

export const metadata: Metadata = {
  title: "Welcome | Indigo by Fortys",
  description: "Welcome to Indigo. Check in and stay in touch with the rooftop.",
};

// Only Indigo is served from this codebase; ?venue= is accepted so printed QR codes
// can carry it, and any other value falls back to Indigo.
export default function WelcomePage() {
  return (
    <main className="min-h-screen bg-signature-gradient flex items-start sm:items-center justify-center px-4 py-6 sm:py-10">
      <WalkInForm venue="indigo" />
    </main>
  );
}
