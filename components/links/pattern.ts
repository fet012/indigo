// components/links/pattern.ts — the links page background: one solid indigo (night, #18012E) with a
// faint repeating pattern of thin line icons (cocktail glass, fork and knife, arch, circle, diamond).
// One SVG tile, 540×108: two rows 54px apart, icons 108px apart, the second row offset by half a step.
// Every icon sits fully inside the tile and the spacing continues across tile edges, so there are no seams.
const STROKE = "#2B1046"; // slightly lighter than the background: noticed second, never competes

const cocktail = "M-7 -7h14L0 2ZM0 2v7M-4.5 9h9";
const forkKnife = "M-6 -9v5.5a2 2 0 0 0 4 0V-9M-4 -9V9M4.5 9V-9c2.5 1.5 3 6 0 8.5";
const arch = "M-6 9V-1a6 6 0 0 1 12 0V9";
const diamond = "M0 -6L6 0L0 6L-6 0Z";

// [x, y, shape]: row A at y=27 (x = 27 + 108n), row B at y=81 (x = 81 + 108n).
const ICONS: [number, number, string][] = [
  [27, 27, cocktail], [135, 27, "circle"], [243, 27, forkKnife], [351, 27, diamond], [459, 27, arch],
  [81, 81, diamond], [189, 81, arch], [297, 81, cocktail], [405, 81, "circle"], [513, 81, forkKnife],
];

const shapes = ICONS.map(([x, y, d]) =>
  d === "circle"
    ? `<circle cx='${x}' cy='${y}' r='4.5'/>`
    : `<path transform='translate(${x} ${y})' d='${d}'/>`
).join("");

const svg =
  "<svg xmlns='http://www.w3.org/2000/svg' width='540' height='108' viewBox='0 0 540 108'>" +
  `<g fill='none' stroke='${STROKE}' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'>${shapes}</g></svg>`;

/** CSS background-image (data: URI, allowed by the CSP's img-src). Use with ICON_PATTERN_SIZE. */
export const ICON_PATTERN = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
export const ICON_PATTERN_SIZE = "540px 108px";
