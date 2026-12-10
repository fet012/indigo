// Progress through the booking: Search → Details → Confirm. Sits on the photo, above the card.
const STEPS = ["Search", "Details", "Confirm"];

export default function StepIndicator({ current }: { current: number }) {
  return (
    <ol className="mb-5 flex w-full max-w-[52rem] items-center justify-center gap-2 px-2 md:mb-7 md:gap-4" aria-label="Booking progress">
      {STEPS.map((label, i) => {
        const step = i + 1;
        const done = step < current;
        const active = step === current;
        return (
          <li key={label} className="flex items-center gap-2 md:gap-4" aria-current={active ? "step" : undefined}>
            <span className="flex items-center gap-2">
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full transition-colors duration-300 ${
                  active ? "bg-indigo-500 ring-4 ring-indigo-500/30" : done ? "bg-indigo-500" : "bg-white/85"
                }`}
                aria-hidden
              >
                {done && (
                  <svg className="h-2.5 w-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="3.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                )}
              </span>
              <span className={`text-sm md:text-base [text-shadow:0_1px_3px_rgba(0,0,0,0.6)] ${active ? "font-semibold text-white" : "text-white/80"}`}>
                {label}
                <span className="sr-only">{done ? " (completed)" : active ? " (current step)" : ""}</span>
              </span>
            </span>
            {step < STEPS.length && <span className="h-px w-8 bg-white/40 sm:w-16 md:w-40" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}
