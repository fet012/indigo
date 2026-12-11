// lib/adminUi.ts — staff dashboard styles: the original Indigo dashboard look (white cards,
// purple accents) with the system font and high-contrast text (near-black, semibold+).
export const admin = {
  h2: "text-3xl font-bold text-gray-950",
  sub: "mt-1 text-sm font-semibold text-gray-800",
  card: "rounded-xl border border-gray-200 bg-white shadow-sm",
  statLabel: "text-xs font-bold uppercase tracking-wider text-gray-800",
  statValue: "mt-2 text-3xl font-bold text-gray-950",
  thead: "border-b border-gray-200 bg-gray-50",
  th: "p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-900",
  td: "p-4 align-top",
  btn: "inline-flex items-center justify-center gap-2 rounded-lg bg-[#4C01A0] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3A0180] disabled:opacity-60",
  btnOutline:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-gray-950 shadow-sm transition hover:border-[#4C01A0] hover:text-[#4C01A0] disabled:opacity-50",
  input:
    "rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-950 placeholder:text-gray-600 outline-none focus:ring-2 focus:ring-[#4C01A0]",
  navItem: (active: boolean) =>
    `flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold transition ${active ? "bg-indigo-50 text-[#4C01A0]" : "text-gray-900 hover:bg-gray-50"}`,
  chip: (active: boolean) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${active ? "border-[#4C01A0] bg-[#4C01A0] text-white" : "border-gray-300 bg-white text-gray-900 hover:border-[#4C01A0]"}`,
  // Contact details: the things staff read out or type back, so they must be the most legible.
  phone: "text-[15px] font-bold text-gray-950 tabular-nums",
  email: "break-all text-sm font-semibold text-gray-950",
  ref: "mt-1 inline-block rounded bg-gray-100 px-1.5 py-0.5 font-mono text-sm font-bold tracking-wide text-gray-950",
};
