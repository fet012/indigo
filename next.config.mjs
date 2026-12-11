/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  images: {
    unoptimized: true, 
  },
  // The booking flow lives at /reservations. Temporary (307) so "/" can become a
  // homepage later without browsers having cached the redirect.
  async redirects() {
    return [{ source: "/", destination: "/reservations", permanent: false }];
  },
};

export default nextConfig;