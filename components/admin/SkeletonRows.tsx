// Table rows shown while a staff table loads: same height as real rows, so nothing jumps.
import { admin } from "@/lib/adminUi";

export default function SkeletonRows({ cols, label }: { cols: number; label: string }) {
  return (
    <>
      {[0, 1, 2, 3].map((r) => (
        <tr key={r}>
          <td colSpan={cols} className="p-4">
            {r === 0 && <span role="status" className="sr-only">{label}</span>}
            <span className="flex items-center gap-8" aria-hidden>
              <span className={`${admin.skeleton} h-4 w-16`} />
              <span className="flex-1 space-y-2">
                <span className={`${admin.skeleton} h-4 w-40`} />
                <span className={`${admin.skeleton} h-3 w-24`} />
              </span>
              <span className={`${admin.skeleton} h-8 w-24`} />
            </span>
          </td>
        </tr>
      ))}
    </>
  );
}
