"use client";
// components/admin/WifiPanel.tsx — "Wi-Fi" tab: guest Wi-Fi sign-ups from the links page,
// newest first, with search and CSV export. Separate from walk-ins (not visits).
import { useCallback, useEffect, useState } from "react";
import EmptyState from "@/components/admin/EmptyState";
import Notice from "@/components/admin/Notice";
import PageHeader from "@/components/admin/PageHeader";
import SkeletonRows from "@/components/admin/SkeletonRows";
import { admin } from "@/lib/adminUi";
import { downloadExport } from "@/lib/download";
import { staffFetch } from "@/lib/staffFetch";

type Signup = { _id: string; firstName: string; phone: string; email: string; marketingOptIn: boolean; createdAt: string };

const when = (iso: string) => {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" });
  return `${date}, ${d.toLocaleTimeString("en-US", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit" })}`;
};

export default function WifiPanel() {
  const [rows, setRows] = useState<Signup[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  async function exportCsv() {
    setExporting(true);
    setExportError("");
    setExportError((await downloadExport(`/api/admin/wifi?q=${encodeURIComponent(q)}&format=csv`)) ?? "");
    setExporting(false);
  }

  const load = useCallback(async (query: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await staffFetch(`/api/admin/wifi?q=${encodeURIComponent(query)}`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      setRows((await res.json()).signups);
    } catch {
      setError("Couldn't load Wi-Fi sign-ups. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(q), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [q, load]);

  return (
    <>
      <PageHeader
        title="Wi-Fi"
        sub="Guests who signed up for Wi-Fi from the QR links page. Not counted as visits."
        action={<button onClick={exportCsv} disabled={exporting} className={`${admin.btnOutline} w-full sm:w-auto`}>{exporting ? "Preparing…" : "Export CSV"}</button>}
      />
      {exportError && <Notice tone="bad" role="alert" className="mb-6">{exportError}</Notice>}

      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or phone"
        aria-label="Search Wi-Fi sign-ups" className={`${admin.input} mb-8 w-full sm:w-80`} />

      {error ? (
        <Notice tone="bad" role="alert">{error}</Notice>
      ) : !loading && rows.length === 0 ? (
        q.trim()
          ? <EmptyState title="No sign-ups match that search.">Check the spelling, or clear the search to see everyone.</EmptyState>
          : <EmptyState title="No Wi-Fi sign-ups yet.">Guests appear here once they connect from the QR page.</EmptyState>
      ) : (
        <table aria-busy={loading} className={`${admin.stackTable} transition-opacity duration-150 ${loading && rows.length ? "opacity-60" : ""}`}>
          <thead className={admin.stackHead}>
            <tr className={admin.thead}>
              <th className={admin.th}>When</th>
              <th className={admin.th}>Guest</th>
              <th className={admin.th}>Contact</th>
              <th className={admin.th}>Marketing</th>
            </tr>
          </thead>
          <tbody className={admin.stackBody}>
            {rows.length === 0 ? (
              <SkeletonRows cols={4} label="Loading…" />
            ) : (
              rows.map((r) => (
                <tr key={r._id} className={admin.stackRow}>
                  <td className={`${admin.stackTd} order-last col-span-2 text-sm font-medium tabular-nums text-muted`}>{when(r.createdAt)}</td>
                  <td className={`${admin.stackTd} text-base font-bold text-gray-950 [overflow-wrap:anywhere]`}>{r.firstName}</td>
                  <td className={`${admin.stackTd} col-span-2 row-start-2`}>
                    <p className={admin.phone}>{r.phone}</p>
                    <p className={`${admin.email} mt-0.5`}>{r.email}</p>
                  </td>
                  {/* No column heading in the stacked layout, so the word goes beside the answer. */}
                  <td className={`${admin.stackTd} col-start-2 row-start-1 text-sm font-semibold text-gray-950`}>
                    <span className="font-medium text-muted xl:hidden">Marketing: </span>{r.marketingOptIn ? "Yes" : "No"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </>
  );
}
