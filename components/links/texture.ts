// components/links/texture.ts — the bar's textured plaster wall, as a tiny tiling SVG noise
// (data: URI, allowed by the CSP's img-src). Layered at low opacity over the night background.
const svg =
  "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'>" +
  "<filter id='p'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/>" +
  "<feColorMatrix values='0 0 0 0 1  0 0 0 0 0.95  0 0 0 0 0.88  0 0 0 0.9 0'/></filter>" +
  "<rect width='100%' height='100%' filter='url(%23p)'/></svg>";

export const PLASTER_TEXTURE = `url("data:image/svg+xml,${svg.replace(/</g, "%3C").replace(/>/g, "%3E")}")`;

// Warm backlight behind the cover (like the lit niches) and indigo depth further down.
export const NIGHT_GLOW =
  "radial-gradient(70% 42% at 50% 16%, rgba(211,154,85,0.26), rgba(211,154,85,0) 72%), " +
  "radial-gradient(120% 55% at 50% 105%, rgba(84,7,143,0.55), rgba(84,7,143,0) 70%)";
