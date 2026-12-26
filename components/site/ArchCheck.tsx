// Success mark: one of the bar's arched niches is drawn, then ticked. Decorative; the heading says it.
export default function ArchCheck() {
  return (
    <svg viewBox="0 0 64 76" className="mx-auto h-[76px] w-16" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 72V32a28 28 0 0 1 56 0v40Z" className="fill-indigo-500/[0.07]" />
      <path
        d="M4 72V32a28 28 0 0 1 56 0v40Z"
        pathLength={1}
        strokeDasharray={1}
        strokeWidth="1.75"
        className="stroke-brass-500 motion-safe:animate-draw"
      />
      <path
        d="M21 42l8 8 15-17"
        pathLength={1}
        strokeDasharray={1}
        strokeWidth="3"
        className="stroke-indigo-500 motion-safe:animate-draw motion-safe:[animation-delay:520ms] motion-safe:[animation-duration:320ms]"
      />
    </svg>
  );
}
