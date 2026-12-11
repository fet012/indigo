"use client";
import { useEffect, useState } from "react";
import { RANGE_KEYS, RANGE_LABELS, type RangeKey } from "@/lib/dateRange";
import { admin } from "@/lib/adminUi";

type WalkInRow = {
  _id: string;
  createdAt: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  visits: number;
  hasBooked: boolean;
  customerType: "new" | "returning";
  reward: "none" | "unclaimed" | "redeemed";
};

type Stats = { total: number; uniqueGuests: number; newGuests: number; returningGuests: number };

const TYPE_TAGS = [
  { key: "all", label: "All guests" },
  { key: "new", label: "New" },
  { key: "returning", label: "Returning" },
] as const;
type TypeKey = (typeof TYPE_TAGS)[number]["key"];

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short" });
const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" });

function Tag({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={admin.chip(active)}
    >
      {children}
    </button>
  );
}

export default function WalkInsPanel() {
  const [range, setRange] = useState<RangeKey>("today");
  const [type, setType] = useState<TypeKey>("all");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<WalkInRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [redeeming, setRedeeming] = useState<string | null>(null);

  // One reward per guest: on success, mark every row for that email as redeemed.
  async function redeem(w: WalkInRow) {
    if (!confirm(`Redeem the complimentary appetizer for ${w.firstName} ${w.lastName}? This can only be done once.`)) return;
    setRedeeming(w._id);
    try {
      const res = await fetch(`/api/admin/walkins/${w._id}/redeem`, { method: "PATCH" });
      const data = await res.json().catch(() => ({}));
      if (res.ok || res.status === 409) {
        setRows((rs) => rs.map((r) => (r.email === w.email ? { ...r, reward: "redeemed" } : r)));
      }
      if (!res.ok) alert(data.message || "Couldn't redeem the reward. Please try again.");
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setRedeeming(null);
    }
  }

  // Debounce the search box.
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const params = new URLSearchParams({ range, type, ...(query ? { q: query } : {}) }).toString();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetch(`/api/admin/walkins?${params}`)
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (cancelled) return;
        setRows(data.walkIns || []);
        setStats(data.stats || null);
        setTruncated(!!data.truncated);
      })
      .catch(() => !cancelled && setError("Couldn't load walk-ins. Please refresh."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [params]);

  return (
    <>
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className={admin.h2}>Walk-ins</h2>
          <p className={admin.sub}>Guests who checked in with the QR code.</p>
        </div>
        <a href={`/api/admin/walkins?${params}&format=csv`} className={admin.btn}>
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
          Export CSV
        </a>
      </div>

      <div className="mb-6 space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {RANGE_KEYS.map((k) => (
            <Tag key={k} active={range === k} onClick={() => setRange(k)}>{RANGE_LABELS[k]}</Tag>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {TYPE_TAGS.map((t) => (
              <Tag key={t.key} active={type === t.key} onClick={() => setType(t.key)}>{t.label}</Tag>
            ))}
          </div>
          <input
            type="search"
            placeholder="Search name, email or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${admin.input} w-full sm:ml-auto sm:w-80`}
          />
        </div>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: "Check-ins", value: stats?.total },
          { label: "Unique guests", value: stats?.uniqueGuests },
          { label: "New guests", value: stats?.newGuests },
          { label: "Returning guests", value: stats?.returningGuests },
        ].map((st) => (
          <div key={st.label} className={`${admin.card} p-5`}>
            <p className={admin.statLabel}>{st.label}</p>
            <p className={admin.statValue}>{loading ? "–" : st.value ?? 0}</p>
          </div>
        ))}
      </div>

      <div className={`${admin.card} overflow-x-auto`}>
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className={admin.thead}>
              <th className={admin.th}>When</th>
              <th className={admin.th}>Guest</th>
              <th className={`${admin.th} hidden md:table-cell`}>Contact</th>
              <th className={admin.th}>Visits</th>
              <th className={admin.th}>Reward</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={5} className="p-6 text-center font-semibold text-gray-900">Loading walk-ins…</td></tr>
            ) : error ? (
              <tr><td colSpan={5} className="p-6 text-center font-semibold text-red-700">{error}</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center font-semibold text-gray-900">No walk-ins match these filters.</td></tr>
            ) : (
              rows.map((w) => (
                <tr key={w._id} className="hover:bg-gray-50">
                  <td className={`${admin.td} whitespace-nowrap`}>
                    <p className="text-[15px] font-bold text-gray-950">{fmtTime(w.createdAt)}</p>
                    <p className="text-sm font-semibold text-gray-900">{fmtDate(w.createdAt)}</p>
                  </td>
                  <td className={admin.td}>
                    <p className="text-[15px] font-bold text-gray-950">{w.firstName} {w.lastName}</p>
                    <div className="mt-1 md:hidden">
                      <p className={admin.phone}>{w.phone}</p>
                      <p className={admin.email}>{w.email}</p>
                    </div>
                  </td>
                  <td className={`${admin.td} hidden md:table-cell`}>
                    <p className={admin.phone}>{w.phone}</p>
                    <p className={`${admin.email} mt-0.5`}>{w.email}</p>
                  </td>
                  <td className={admin.td}>
                    <p className={`font-bold ${w.customerType === "returning" ? "text-blue-800" : "text-green-800"}`}>
                      {w.customerType === "returning" ? "Returning" : "New"}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-gray-900">
                      {w.visits} {w.visits === 1 ? "visit" : "visits"}{w.hasBooked ? " · has reserved" : ""}
                    </p>
                  </td>
                  <td className={`${admin.td} whitespace-nowrap`}>
                    {w.reward === "unclaimed" ? (
                      <button onClick={() => redeem(w)} disabled={redeeming === w._id} className={admin.btn}>
                        {redeeming === w._id ? "Redeeming…" : "Redeem Reward"}
                      </button>
                    ) : w.reward === "redeemed" ? (
                      <span className="text-sm font-semibold text-gray-800">Appetizer redeemed</span>
                    ) : (
                      <span className="text-gray-500">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {truncated && (
          <p className="border-t border-gray-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900">
            Showing the most recent 5,000 check-ins. Narrow the date range to see older entries.
          </p>
        )}
      </div>
    </>
  );
}
