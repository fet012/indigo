// lib/adminUi.ts — plain, high-contrast styles for the staff dashboard.
export const admin = {
  h2: "text-2xl font-bold text-black",
  card: "rounded-md border border-gray-300 bg-white",
  th: "px-4 py-3 text-left text-sm font-semibold text-black",
  td: "px-4 py-3 align-top",
  btn: "inline-flex items-center justify-center gap-2 rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black disabled:opacity-50",
  btnOutline:
    "inline-flex items-center justify-center gap-2 rounded-md border border-gray-400 bg-white px-3 py-2 text-sm font-semibold text-black hover:bg-gray-100 disabled:opacity-50",
  input:
    "rounded-md border border-gray-400 bg-white px-3 py-2 text-sm text-black outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900",
  tab: (active: boolean) =>
    `rounded-md px-3 py-2 text-sm font-semibold ${active ? "bg-gray-900 text-white" : "text-black hover:bg-gray-100"}`,
  chip: (active: boolean) =>
    `whitespace-nowrap rounded-md border px-3 py-1.5 text-sm font-semibold ${active ? "border-gray-900 bg-gray-900 text-white" : "border-gray-400 bg-white text-black hover:bg-gray-100"}`,
};
