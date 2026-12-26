"use client";
// components/admin/WifiPanel.tsx — "Wi-Fi" tab: guest Wi-Fi sign-ups from the links page,
// newest first, with search and CSV export. Separate from walk-ins (not visits).
import { useCallback, useEffect, useState } from "react";
import SkeletonRows from "@/components/admin/SkeletonRows";
import { admin } from "@/lib/adminUi";

type Signup = { _id: string; firstName: string; phone: string; email: string; marketingOptIn: boolean; createdAt: string };

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

export default function WifiPanel() {
  const [rows, setRows] = useState<Signup[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (query: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/wifi?q=${encodeURIComponent(query)}`, { cache: "no-store" });
      if (res.status === 401) { window.location.href = "/admin/login"; return; }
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
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className={admin.h2}>Wi-Fi</h2>
          <p className={admin.sub}>Guests who signed up for Wi-Fi from the QR links page. Not counted as visits.</p>
        </div>
        <a href={`/api/admin/wifi?q=${encodeURIComponent(q)}&format=csv`} className={admin.btn}>Export CSV</a>
      </div>

      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or phone"
        aria-label="Search Wi-Fi sign-ups" className={`${admin.input} w-full sm:w-80`} />

      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}

      <div className={`${admin.card} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead>
            <tr className={admin.thead}>
              <th className={admin.th}>When</th>
              <th className={admin.th}>Guest</th>
              <th className={admin.th}>Contact</th>
              <th className={admin.th}>Marketing</th>
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0 && <SkeletonRows cols={4} label="Loading…" />}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={4} className={`${admin.td} text-center font-semibold text-gray-800`}>No Wi-Fi sign-ups yet.</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r._id} className="border-b border-gray-200 transition-colors last:border-0 hover:bg-gray-50">
                <td className={`${admin.td} whitespace-nowrap font-semibold text-gray-900`}>{when(r.createdAt)}</td>
                <td className={`${admin.td} font-bold text-gray-950`}>{r.firstName}</td>
                <td className={admin.td}>
                  <p className={admin.phone}>{r.phone}</p>
                  <p className={`${admin.email} mt-0.5`}>{r.email}</p>
                </td>
                <td className={`${admin.td} font-semibold text-gray-900`}>{r.marketingOptIn ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && rows.length > 0 && <p className="p-4 text-sm font-semibold text-gray-800">Loading…</p>}
      </div>
    </div>
  );
}
