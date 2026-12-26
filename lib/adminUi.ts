// lib/adminUi.ts — staff dashboard styles: the original Indigo dashboard look (white cards,
// purple accents) with the system font and high-contrast text (near-black, semibold+).
export const admin = {
  h2: "text-[1.75rem] font-bold leading-tight tracking-tight text-gray-950",
  sub: "mt-1 text-sm font-semibold text-gray-800",
  card: "rounded-xl border border-gray-200 bg-white",
  statLabel: "text-sm font-semibold text-gray-800",
  statValue: "mt-1 text-2xl md:text-3xl font-bold tabular-nums tracking-tight text-gray-950",
  thead: "border-b border-gray-200 bg-gray-50",
  th: "px-3 py-3 md:px-4 text-left text-sm font-bold text-gray-900",
  td: "px-3 py-4 md:px-4 align-top",
  btn: "inline-flex items-center justify-center gap-2 rounded-lg bg-[#4C01A0] px-4 py-2.5 text-sm font-semibold text-white transition-[background-color,border-color,color,transform] duration-150 hover:bg-[#3A0180] active:scale-[0.98] disabled:opacity-60",
  btnOutline:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-gray-950 transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] hover:border-[#4C01A0] hover:text-[#4C01A0] disabled:opacity-50",
  input:
    "rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-950 placeholder:text-gray-600 outline-none focus:ring-2 focus:ring-[#4C01A0]",
  navItem: (active: boolean) =>
    `flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold transition-colors duration-150 ${active ? "bg-[#F1EAFA] text-[#4C01A0]" : "text-gray-900 hover:bg-gray-50"}`,
  chip: (active: boolean) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-[background-color,border-color,color,transform] duration-150 ${active ? "border-[#4C01A0] bg-[#4C01A0] text-white" : "border-gray-300 bg-white text-gray-900 hover:border-[#4C01A0]"}`,
  /** Placeholder bar while data loads. */
  skeleton: "block rounded bg-gray-200 motion-safe:animate-pulse",
  dialog: "motion-safe:animate-fade-up",
  scrim: "bg-night/60 motion-safe:animate-fade-in",
  // Contact details: the things staff read out or type back, so they must be the most legible.
  phone: "text-[15px] font-bold text-gray-950 tabular-nums",
  email: "break-all text-sm font-semibold text-gray-950",
  ref: "mt-1 inline-block rounded bg-gray-100 px-1.5 py-0.5 font-mono text-sm font-bold tracking-wide text-gray-950",
};
