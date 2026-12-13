// app/sitemap.ts → /sitemap.xml. Public pages only; add the homepage here once "/" stops redirecting.
import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/unsubscribe";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  return [
    { url: `${base}/reservations`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
