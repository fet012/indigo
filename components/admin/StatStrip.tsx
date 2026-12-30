// Row of numbers at the top of a tab: thin dividers instead of boxes, two by two on phones.
import { admin } from "@/lib/adminUi";

export type Stat = {
  label: string;
  value: React.ReactNode;
  /** Quiet text beside the number, e.g. "of 70". */
  suffix?: string;
  /** Something under the number, e.g. the seats bar. */
  extra?: React.ReactNode;
};

export default function StatStrip({ stats }: { stats: Stat[] }) {
  return (
    <dl className="mb-8 grid grid-cols-2 gap-y-6 md:grid-cols-4">
      {stats.map((s, i) => (
        <div
          key={s.label}
          className={`border-desk-line pr-4 ${i % 2 ? "border-l pl-4 md:pl-6" : i ? "md:border-l md:pl-6" : ""}`}
        >
          <dt className={admin.statLabel}>{s.label}</dt>
          <dd>
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className={admin.statValue}>{s.value}</span>
              {s.suffix && <span className="text-sm font-medium text-muted">{s.suffix}</span>}
            </span>
            {s.extra}
          </dd>
        </div>
      ))}
    </dl>
  );
}
