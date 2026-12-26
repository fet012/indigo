// app/sitemap.ts → /sitemap.xml. Public pages only.
// /menu/ is the static folder served by Apache (public_html/menu), listed here but not a route in this app.
import type { MetadataRoute } from "next";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy";
import { appUrl } from "@/lib/unsubscribe";
import { venueConfig } from "@/lib/venue.config";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/reservations`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}${venueConfig.links.menu}`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/privacy`, lastModified: PRIVACY_POLICY_VERSION, changeFrequency: "yearly", priority: 0.3 },
  ];
}
