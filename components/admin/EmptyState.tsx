// Shown where a list would be when there is nothing in it.
import { admin } from "@/lib/adminUi";

export default function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="border-t border-desk-line py-10">
      <p className={admin.h3}>{title}</p>
      {children && <p className="mt-1 max-w-prose text-sm font-medium text-muted">{children}</p>}
    </div>
  );
}
