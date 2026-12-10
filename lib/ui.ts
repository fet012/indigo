// lib/ui.ts
// Shared class recipes for the guest-facing pages (booking + welcome), so fields and
// buttons look and behave identically everywhere.

export const labelCls =
  "mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-ink";

export const fieldCls =
  "block w-full min-h-[52px] rounded-input border border-line bg-cream px-4 text-base text-ink " +
  "placeholder:text-muted outline-none transition-colors duration-150 " +
  "focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 " +
  "aria-[invalid=true]:border-red-600 disabled:cursor-not-allowed disabled:opacity-60";

export const selectCls = `${fieldCls} appearance-none pr-11 cursor-pointer`;

export const btnPrimary =
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-indigo-500 px-8 text-base font-medium text-white " +
  "transition-[background-color,transform] duration-150 hover:bg-indigo-900 active:scale-[0.98] " +
  "disabled:cursor-not-allowed disabled:bg-lavender-300 disabled:active:scale-100";

export const btnSecondary =
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-line bg-white px-6 text-base font-medium text-indigo-900 " +
  "transition-colors duration-150 hover:border-indigo-500";

export const btnText =
  "inline-flex min-h-[44px] items-center rounded-md px-2 -mx-2 font-medium text-indigo-500 hover:text-indigo-900 hover:underline underline-offset-4";

export const errorTextCls = "mt-1.5 text-sm text-red-700";
