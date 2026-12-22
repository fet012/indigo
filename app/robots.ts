// app/robots.ts → /robots.txt
// Only the links page ("/") and the public booking pages are crawlable. Staff, guest-specific and check-in pages are not.
// (Those pages also send `noindex`, which is what actually keeps them out of results.)
import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/unsubscribe";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/$", "/reservations", "/privacy"],
      disallow: ["/admin", "/manage", "/api/", "/unsubscribe", "/welcome", "/review"],
    },
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
