// Table rows shown while a staff table loads: same height as real rows, so nothing jumps.
import { admin } from "@/lib/adminUi";

export default function SkeletonRows({ cols, label }: { cols: number; label: string }) {
  return (
    <>
      {[0, 1, 2, 3].map((r) => (
        <tr key={r} className="block xl:table-row">
          <td colSpan={cols} className="block px-0 py-5 xl:table-cell">
            {r === 0 && <span role="status" className="sr-only">{label}</span>}
            <span className="flex items-center gap-6" aria-hidden>
              <span className={`${admin.skeleton} h-4 w-16`} />
              <span className="min-w-0 flex-1 space-y-2">
                <span className={`${admin.skeleton} h-4 w-40 max-w-full`} />
                <span className={`${admin.skeleton} h-3 w-24 max-w-full`} />
              </span>
              <span className={`${admin.skeleton} h-11 w-28 shrink-0 rounded-full`} />
            </span>
          </td>
        </tr>
      ))}
    </>
  );
}
