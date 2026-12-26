// Progress through the booking: Search → Details → Confirm. Sits on the photo, above the card.
// The line to the next step fills as each one is completed.
const STEPS = ["Search", "Details", "Confirm"];

export default function StepIndicator({ current }: { current: number }) {
  return (
    <ol className="mb-5 flex w-full max-w-[46rem] items-center px-2 md:mb-7" aria-label="Booking progress">
      {STEPS.map((label, i) => {
        const step = i + 1;
        const done = step < current;
        const active = step === current;
        const last = step === STEPS.length;
        return (
          <li key={label} className={`flex items-center ${last ? "" : "flex-1"}`} aria-current={active ? "step" : undefined}>
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 ${
                done ? "border-brass-300 bg-brass-300" : active ? "border-brass-300 bg-night" : "border-white/50 bg-night/60"
              }`}
              aria-hidden
            >
              {done ? (
                <svg className="h-3 w-3 text-night" fill="none" stroke="currentColor" strokeWidth="3.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <span className={`h-2 w-2 rounded-full bg-brass-300 transition-transform duration-300 ease-settle ${active ? "scale-100" : "scale-0"}`} />
              )}
            </span>
            <span className={`ml-2 text-sm transition-colors duration-300 md:text-base ${active ? "font-semibold text-white" : "text-white/80"}`}>
              {label}
              <span className="sr-only">{done ? " (completed)" : active ? " (current step)" : ""}</span>
            </span>
            {!last && (
              <span className="relative mx-3 h-px flex-1 overflow-hidden bg-white/30 md:mx-5" aria-hidden>
                <span
                  className={`absolute inset-0 origin-left bg-brass-300 transition-transform duration-500 ease-settle motion-reduce:transition-none ${
                    done ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
