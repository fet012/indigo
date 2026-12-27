/** @type {import('next').NextConfig} */

// Sent with every response. No HSTS here: Vercel adds it, and on cPanel turn it on only once
// HTTPS (AutoSSL) is confirmed working for the domain, as browsers cache it for the max-age.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { 
    key: "Content-Security-Policy", 
    value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://api.resend.com; frame-ancestors 'self';" 
  },
];

const nextConfig = {
  // Self-contained server in .next/standalone for cPanel (Node.js app). After `npm run build`, copy
  // `public/` to `.next/standalone/public` and `.next/static` to `.next/standalone/.next/static`.
  output: "standalone",
  poweredByHeader: false,
  experimental: {
    // Runs instrumentation.ts at startup (connects to MongoDB before the first request).
    instrumentationHook: true,
  },
  images: {
    // Serve photos as-is. The optimiser needs `sharp` and a lot of RAM per resize, which cPanel's
    // shared Node hosting often can't provide. Keep files in public/images compressed by hand.
    unoptimized: true,
  },
  async redirects() {
    // The old review form is gone: saved links go to Google (same URL as venueConfig.links.review).
    return [{ source: "/review", destination: "https://g.page/r/CeBx8hJqK79sEAE/review", permanent: false }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Manage links carry the booking token in the URL: never leak it as a referrer.
      { source: "/manage/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      // Venue photos aren't content-hashed, so cache for a week rather than forever.
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
    ];
  },
};

export default nextConfig;