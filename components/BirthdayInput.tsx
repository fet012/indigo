"use client";
// Birthday as day + month only (no year): used to send birthday emails later.
// Shared by the reservation form and the walk-in form. Values are strings ("" = not set).
import { selectCls } from "@/lib/ui";
import { MONTHS, daysInMonth } from "@/lib/birthday";

const Chevron = () => (
  <svg className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
  </svg>
);

export default function BirthdayInput({
  id,
  month,
  day,
  onChange,
  labelClassName,
  label = "Birthday",
  help,
  selectClassName = selectCls,
}: {
  id: string;
  month: string;
  day: string;
  onChange: (month: string, day: string) => void;
  labelClassName: string;
  label?: string;
  help?: string;
  selectClassName?: string;
}) {
  const maxDay = month ? daysInMonth(Number(month)) : 31;
  return (
    <div>
      <span id={`${id}-label`} className={labelClassName}>{label}</span>
      <div className="grid grid-cols-2 gap-3" role="group" aria-labelledby={`${id}-label`} aria-describedby={help ? `${id}-help` : undefined}>
        <div className="relative">
          <select
            id={id}
            aria-label="Birthday month"
            value={month}
            // Clear the day if it doesn't exist in the newly picked month (e.g. 31 → February).
            onChange={(e) => {
              const m = e.target.value;
              onChange(m, m && Number(day) > daysInMonth(Number(m)) ? "" : day);
            }}
            className={selectClassName}
          >
            <option value="">Month</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <Chevron />
        </div>
        <div className="relative">
          <select aria-label="Birthday day" value={day} onChange={(e) => onChange(month, e.target.value)} className={selectClassName}>
            <option value="">Day</option>
            {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <Chevron />
        </div>
      </div>
      {help && <p id={`${id}-help`} className="mt-1.5 text-sm text-muted">{help}</p>}
    </div>
  );
}
