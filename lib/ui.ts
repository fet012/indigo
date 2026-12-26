// lib/ui.ts
// Shared class recipes for the guest-facing pages (booking + welcome), so fields and
// buttons look and behave identically everywhere.

/** The porcelain card every guest page sits on. Add a max-width (and an entrance) per page. */
export const cardCls =
  "w-full rounded-[1.5rem] bg-porcelain p-6 shadow-[0_24px_80px_rgba(12,0,26,0.45)] sm:p-10";

export const headingCls =
  "text-balance font-display text-[2.125rem] font-semibold leading-[1.1] tracking-[-0.01em] text-indigo-950 outline-none md:text-[2.75rem]";

export const labelCls =
  "mb-2 block text-sm font-semibold text-indigo-950";

export const fieldCls =
  "block w-full min-h-[52px] rounded-input border border-edge bg-white px-4 text-base text-ink " +
  "placeholder:text-muted outline-none transition-colors duration-150 " +
  "hover:border-muted/60 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 " +
  "aria-[invalid=true]:border-red-600 disabled:cursor-not-allowed disabled:opacity-60";

export const selectCls = `${fieldCls} appearance-none pr-11 cursor-pointer`;

export const btnPrimary =
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-indigo-500 px-8 text-base font-medium text-white " +
  "transition-[background-color,transform] duration-150 hover:bg-indigo-900 active:scale-[0.98] " +
  "disabled:cursor-not-allowed disabled:bg-[#E6DEEC] disabled:text-[#665A73] disabled:active:scale-100";

export const btnSecondary =
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-edge bg-white px-6 text-base font-medium text-indigo-900 " +
  "transition-[border-color,transform] duration-150 hover:border-indigo-500 active:scale-[0.98]";

export const btnText =
  "inline-flex min-h-[44px] items-center rounded-md px-2 -mx-2 font-medium text-indigo-500 hover:text-indigo-900 hover:underline underline-offset-4";

export const errorTextCls = "mt-1.5 text-sm text-red-700 motion-safe:animate-fade-in";

/**
 * Tappable choice (day, time, party size): a <label class="relative"> holding a native radio with
 * "peer sr-only", then a <span> with this class. The browser handles arrow keys and selection.
 */
export const choiceCls =
  "flex min-h-[48px] w-full cursor-pointer select-none items-center justify-center rounded-input border border-edge bg-white text-sm font-medium tabular-nums whitespace-nowrap sm:text-[0.9375rem] text-ink " +
  "transition-[background-color,border-color,color,transform] duration-150 hover:border-indigo-500 active:scale-[0.96] " +
  "peer-checked:border-indigo-500 peer-checked:bg-indigo-500 peer-checked:text-white " +
  "peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-porcelain " +
  "peer-disabled:cursor-not-allowed peer-disabled:border-line peer-disabled:bg-transparent peer-disabled:font-normal peer-disabled:text-muted/70 peer-disabled:active:scale-100";
