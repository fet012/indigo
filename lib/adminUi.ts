// lib/adminUi.ts — staff dashboard styles: dark indigo sidebar, white pages, thin lines.
// Solid purple = the one main action in an area. Brass = the current tab, on dark only.
const press = "transition-[background-color,border-color,color,transform] duration-150 motion-safe:active:scale-[0.98]";
const button = `inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-semibold ${press} disabled:cursor-not-allowed disabled:opacity-50`;

export const admin = {
  h2: "text-[2rem] font-bold leading-tight tracking-tight text-gray-950",
  h3: "text-lg font-bold leading-snug text-gray-950",
  sub: "mt-1 text-sm font-medium text-muted",
  label: "block text-sm font-semibold text-gray-950",

  /** Only for the reward lookup. Tables and stats sit straight on the page. */
  card: "rounded-xl border border-desk-line bg-white",
  statLabel: "text-sm font-medium text-muted",
  statValue: "mt-1 text-[2rem] font-bold leading-none tabular-nums tracking-tight text-gray-950",

  thead: "border-b border-desk-field/50",
  th: "whitespace-nowrap px-3 py-2.5 text-left text-sm font-medium text-muted first:pl-0 last:pr-0",
  td: "px-3 py-4 align-top first:pl-0 last:pr-0",
  tbody: "divide-y divide-desk-line text-sm",
  row: "transition-colors hover:bg-desk-hover",

  // Lists that are a table from 1280px and stacked blocks below it, so nothing is cut off on phones.
  // Put `stackTable` on <table>, `stackHead` on <thead>, and so on; each cell says where it sits in the block.
  stackTable: "block w-full text-left xl:table",
  stackHead: "hidden xl:table-header-group",
  stackBody: "block divide-y divide-desk-line border-t border-desk-line text-sm xl:table-row-group xl:border-t-0",
  stackRow: "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1.5 py-5 transition-colors xl:table-row xl:hover:bg-desk-hover",
  stackTd: "p-0 xl:px-3 xl:py-4 xl:align-top xl:first:pl-0 xl:last:pr-0",

  btn: `${button} bg-indigo-500 text-white hover:bg-indigo-900`,
  btnOutline: `${button} border border-desk-field bg-white text-gray-950 hover:border-indigo-500 hover:text-indigo-500`,
  btnDanger: `${button} border border-red-700 bg-white text-red-800 hover:bg-red-50`,
  btnIcon: `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-desk-field bg-white text-gray-950 ${press} hover:border-indigo-500 hover:text-indigo-500`,
  btnOnDark: `${button} bg-brass-300 text-night hover:bg-brass-500`,
  link: "inline-flex min-h-[44px] items-center text-sm font-semibold text-indigo-500 underline decoration-indigo-500/40 underline-offset-4 hover:decoration-indigo-500",

  input:
    "h-11 rounded-lg border border-desk-field bg-white px-3 text-base md:text-sm font-semibold text-gray-950 placeholder:font-medium placeholder:text-muted outline-none hover:border-gray-950 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500",
  textarea:
    "rounded-lg border border-desk-field bg-white px-3 py-2.5 text-base md:text-sm font-semibold text-gray-950 placeholder:font-medium placeholder:text-muted outline-none hover:border-gray-950 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500",
  chip: (active: boolean) =>
    `inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold ${press} ${active ? "border-indigo-500 bg-indigo-500 text-white" : "border-desk-field bg-white text-gray-950 hover:border-indigo-500"}`,
  navItem: (active: boolean) =>
    `flex h-11 items-center gap-2 rounded-lg px-2.5 text-sm font-semibold transition-colors duration-150 md:w-full md:gap-3 md:px-4 ${active ? "bg-brass-300 text-night" : "text-plaster hover:bg-night-lift"}`,

  // globals.css draws a lavender focus ring that is too faint on white. Put these on the wrapper.
  ringLight: "[&_*:focus-visible]:ring-indigo-500 [&_*:focus-visible]:ring-offset-white",
  ringDark: "[&_*:focus-visible]:ring-brass-300 [&_*:focus-visible]:ring-offset-night",

  /** Placeholder bar while data loads. */
  skeleton: "block rounded bg-desk-line motion-safe:animate-pulse",
  dialog:
    "m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] overflow-y-auto whitespace-normal rounded-xl bg-white p-0 text-left font-admin text-gray-950 shadow-soft backdrop:bg-night/70 motion-safe:animate-fade-in",
  // Still used by the old dialogs. Delete once the last one is converted (stage 3).
  scrim: "bg-night/60 motion-safe:animate-fade-in",

  notice: {
    good: "border-green-700 bg-green-50 text-green-900",
    warn: "border-amber-700 bg-amber-50 text-amber-900",
    bad: "border-red-700 bg-red-50 text-red-900",
  },
  noticeBox: "rounded-lg border px-4 py-3 text-sm font-semibold",

  // Contact details: the things staff read out or type back, so they must be the most legible.
  phone: "text-base font-bold text-gray-950 tabular-nums",
  email: "text-sm font-semibold text-gray-950 [overflow-wrap:anywhere]",
  ref: "mt-1 inline-block rounded bg-gray-100 px-1.5 py-0.5 font-mono text-sm font-bold tracking-wide text-gray-950",
  note: "inline-block rounded-lg bg-desk-tint px-2.5 py-1.5 text-sm font-semibold text-indigo-900",
};
