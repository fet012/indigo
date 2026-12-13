/* eslint-disable @next/next/no-page-custom-font */
import type { Metadata } from "next";
import "./globals.css";
import { appUrl } from "@/lib/unsubscribe";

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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Montserrat:wght@400;500;600&family=Pinyon+Script&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}