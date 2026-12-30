// Title of a tab, the line under it, and its main action on the right.
import { admin } from "@/lib/adminUi";

export default function PageHeader({ title, sub, action }: { title: string; sub: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className={admin.h2}>{title}</h1>
        <p className={admin.sub}>{sub}</p>
      </div>
      {action}
    </div>
  );
}
