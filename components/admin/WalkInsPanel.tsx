"use client";
import { useEffect, useState } from "react";
import { RANGE_KEYS, RANGE_LABELS, type RangeKey } from "@/lib/dateRange";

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
      className={`px-4 py-2 rounded-full text-sm font-medium border transition whitespace-nowrap ${active ? "bg-[#4C01A0] border-[#4C01A0] text-white" : "bg-white border-gray-200 text-gray-600 hover:border-[#4C01A0]"}`}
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
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-3xl font-semibold text-gray-900">Walk-ins</h2>
          <p className="text-sm text-gray-500 mt-1">Guests who checked in with the QR code.</p>
        </div>
        <a
          href={`/api/admin/walkins?${params}&format=csv`}
          className="bg-[#4C01A0] text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-[#3A0180] transition shadow-sm flex items-center gap-2 w-full sm:w-auto justify-center"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
          Export CSV
        </a>
      </div>

      {/* FILTER TAGS */}
      <div className="space-y-3 mb-6">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {RANGE_KEYS.map((k) => (
            <Tag key={k} active={range === k} onClick={() => setRange(k)}>{RANGE_LABELS[k]}</Tag>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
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
            className="sm:ml-auto w-full sm:w-72 bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#4C01A0]"
          />
        </div>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Check-ins", value: stats?.total },
          { label: "Unique Guests", value: stats?.uniqueGuests },
          { label: "New Guests", value: stats?.newGuests },
          { label: "Returning Guests", value: stats?.returningGuests },
        ].map((s) => (
          <div key={s.label} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">{s.label}</p>
            <p className="text-3xl font-display font-semibold text-gray-900 mt-2">{loading ? "–" : s.value ?? 0}</p>
          </div>
        ))}
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                <th className="p-4 font-semibold">When</th>
                <th className="p-4 font-semibold">Guest</th>
                <th className="p-4 font-semibold hidden md:table-cell">Contact</th>
                <th className="p-4 font-semibold">Visits</th>
                <th className="p-4 font-semibold">Reward</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-sm">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-500">Loading walk-ins...</td></tr>
              ) : error ? (
                <tr><td colSpan={5} className="p-8 text-center text-red-600">{error}</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-gray-500">No walk-ins match these filters.</td></tr>
              ) : (
                rows.map((w) => (
                  <tr key={w._id} className="hover:bg-gray-50 transition">
                    <td className="p-4 whitespace-nowrap">
                      <p className="font-semibold text-gray-900">{fmtTime(w.createdAt)}</p>
                      <p className="text-xs text-gray-500">{fmtDate(w.createdAt)}</p>
                    </td>
                    <td className="p-4">
                      <p className="font-medium text-gray-900">{w.firstName} {w.lastName}</p>
                      <p className="text-xs text-gray-500 md:hidden">{w.phone}</p>
                    </td>
                    <td className="p-4 hidden md:table-cell">
                      <p className="text-xs text-gray-900">{w.phone}</p>
                      <p className="text-xs text-gray-500 truncate max-w-[220px]">{w.email}</p>
                    </td>
                    <td className="p-4">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${w.customerType === "returning" ? "bg-indigo-50 text-[#4C01A0]" : "bg-green-50 text-green-700"}`}>
                        {w.customerType === "returning" ? "Returning" : "New"}
                      </span>
                      <p className="text-[11px] text-gray-500 mt-1">
                        {w.visits} {w.visits === 1 ? "visit" : "visits"}{w.hasBooked ? " · has reserved" : ""}
                      </p>
                    </td>
                    <td className="p-4 whitespace-nowrap">
                      {w.reward === "unclaimed" ? (
                        <button
                          onClick={() => redeem(w)}
                          disabled={redeeming === w._id}
                          className="bg-[#4C01A0] text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-[#3A0180] transition disabled:opacity-60"
                        >
                          {redeeming === w._id ? "Redeeming…" : "Redeem Reward"}
                        </button>
                      ) : w.reward === "redeemed" ? (
                        <span className="text-xs text-gray-500">Appetizer redeemed</span>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {truncated && (
          <p className="p-4 text-xs text-amber-700 bg-amber-50 border-t border-amber-100">
            Showing the most recent 5,000 check-ins. Narrow the date range to see older entries.
          </p>
        )}
      </div>
    </>
  );
}
