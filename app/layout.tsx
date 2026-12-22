import type { Metadata } from "next";
import { Cormorant_Garamond, Montserrat, Pinyon_Script } from "next/font/google";
import "./globals.css";
import { appUrl } from "@/lib/unsubscribe";

// Self-hosted at build time (next/font): served from our own domain, so the CSP (style-src/font-src
// 'self') allows them. A Google Fonts <link> is blocked by that CSP. Tailwind's font-display /
// font-sans / font-script read these variables (tailwind.config.ts).
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});
const sans = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans", display: "swap" });
const script = Pinyon_Script({ subsets: ["latin"], weight: "400", variable: "--font-script", display: "swap" });

const TITLE = "Reserve your table | Indigo by Fortys";
const DESCRIPTION =
  "An evening above Lagos, hosted by Indigo. Reserve your table at the rooftop in Surulere: cocktails, dining and city views, Tuesday to Sunday from 4pm.";
// 1200×630, cropped from venue-2.jpg. Keep it under ~300 KB or WhatsApp skips the preview.
const SHARE_IMAGE = { url: "/images/og-share.jpg", width: 1200, height: 630, alt: "The illuminated Indigo by Fortys sign above the bar" };

export const metadata: Metadata = {
  // Makes the relative image/canonical URLs absolute, as WhatsApp, X and Facebook require.
  metadataBase: new URL(appUrl()),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Indigo by Fortys",
  openGraph: {
    type: "website",
    siteName: "Indigo by Fortys",
    locale: "en_NG",
    url: "/reservations",
    title: TITLE,
    description: DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [SHARE_IMAGE.url],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${script.variable}`}>
      <body className="min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}