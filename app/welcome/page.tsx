// app/welcome/page.tsx — QR code destination: /welcome?venue=indigo
import type { Metadata } from "next";
import SiteShell from "@/components/site/SiteShell";
import WalkInForm from "@/components/WalkInForm";

export const metadata: Metadata = {
  title: "Welcome | Indigo by Fortys",
  description: "Welcome to Indigo. Check in and stay in touch with the rooftop.",
  // In-venue QR check-in only: keep it out of search so the welcome reward isn't found online.
  robots: { index: false, follow: false },
};

// Only Indigo is served from this codebase; ?venue= is accepted so printed QR codes
// can carry it, and any other value falls back to Indigo.
export default function WelcomePage() {
  return (
    <SiteShell>
      <WalkInForm venue="indigo" />
    </SiteShell>
  );
}
