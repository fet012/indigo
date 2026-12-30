"use client";
import { useCallback, useEffect, useState } from "react";
import { RANGE_KEYS, RANGE_LABELS, type RangeKey } from "@/lib/dateRange";
import { admin } from "@/lib/adminUi";
import { staffFetch } from "@/lib/staffFetch";
import { downloadExport } from "@/lib/download";
import Dialog, { DialogHeader } from "@/components/admin/Dialog";
import EmptyState from "@/components/admin/EmptyState";
import { useFeedback } from "@/components/admin/Feedback";
import Notice from "@/components/admin/Notice";
import PageHeader from "@/components/admin/PageHeader";
import SkeletonRows from "@/components/admin/SkeletonRows";
import StatStrip from "@/components/admin/StatStrip";
import RewardLookup from "@/components/admin/RewardLookup";
import type { WelcomeRewardStatus } from "@/lib/rewards";
import WelcomeRewardNote from "@/components/admin/WelcomeRewardNote";
import BirthdayReward from "@/components/admin/BirthdayReward";

type WalkInRow = {
  _id: string;
  createdAt: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  visits: number;
  visitNumber: number; // which visit this check-in was for the guest (1st, 2nd…)
  hasBooked: boolean;
  customerType: "new" | "returning";
  reward: WelcomeRewardStatus;
  rewardValidUntil?: string;
  guestId?: string;
  guestCode?: string; // Guest ID, e.g. "NGOZI-2222"
  birthdayReward: "none" | "unclaimed" | "redeemed";
};

type Stats = { total: number; uniqueGuests: number; newGuests: number; returningGuests: number };

const TYPE_TAGS = [
  { key: "all", label: "All guests" },
  { key: "new", label: "New" },
  { key: "returning", label: "Returning" },
] as const;
type TypeKey = (typeof TYPE_TAGS)[number]["key"];

const FILTERS = "-mx-4 flex gap-2 overflow-x-auto px-4 py-1.5 scrollbar-none sm:-mx-1.5 sm:flex-wrap sm:px-1.5";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short" });
const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit" }); // "7:30 PM", as in Reservations

/** 1 → "1st", 2 → "2nd", 11 → "11th", 23 → "23rd". */
function ordinal(n: number) {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${suffix}`;
}

/** Every QR check-in by one guest (GET /api/admin/walkins/[id]/visits). */
function VisitHistoryDialog({ walkIn, onClose }: { walkIn: WalkInRow; onClose: () => void }) {
  const [visits, setVisits] = useState<{ venue: string; visitedAt: string }[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    staffFetch(`/api/admin/walkins/${walkIn._id}/visits`)
      .then(async (res) => {
        if (!res.ok) throw new Error();
        setVisits((await res.json()).visits || []);
      })
      .catch(() => setError("Couldn't load the visit history. Please try again."));
  }, [walkIn._id]);

  return (
    <Dialog labelledBy="visit-history-title" onClose={onClose} width="max-w-md">
      <DialogHeader id="visit-history-title" title={`${walkIn.firstName} ${walkIn.lastName}`} onClose={onClose} />
      <p className={`${admin.phone} mt-1`}>{walkIn.phone}</p>
      <p className={admin.email}>{walkIn.email}</p>
      <h3 className="mt-6 border-b border-desk-line pb-2 text-sm font-medium text-muted">
        Visit history{visits ? ` · ${visits.length} ${visits.length === 1 ? "visit" : "visits"}` : ""}
      </h3>
      {error ? (
        <Notice tone="bad" role="alert" className="mt-4">{error}</Notice>
      ) : !visits ? (
        <p role="status" className="py-4 text-sm font-medium text-muted">Loading…</p>
      ) : (
        <ol className="divide-y divide-desk-line">
          {visits.map((v, i) => (
            <li key={v.visitedAt + i} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3 text-sm">
              <span className="font-semibold text-gray-950">{ordinal(visits.length - i)} visit</span>
              <span className="font-medium tabular-nums text-gray-950">
                {new Date(v.visitedAt).toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                {" · "}
                {fmtTime(v.visitedAt)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Dialog>
  );
}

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

/** `initialSearch`: opened from the search bar for one guest, so show all their check-ins. */
export default function WalkInsPanel({ initialSearch = "" }: { initialSearch?: string }) {
  const [range, setRange] = useState<RangeKey>(initialSearch ? "all" : "today");
  const [type, setType] = useState<TypeKey>("all");
  const [search, setSearch] = useState(initialSearch);
  const [query, setQuery] = useState(initialSearch);
  const [rows, setRows] = useState<WalkInRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [redeeming, setRedeeming] = useState<string | null>(null);
  const [historyFor, setHistoryFor] = useState<WalkInRow | null>(null);
  const closeHistory = useCallback(() => setHistoryFor(null), []);
  const { confirmAction, showError } = useFeedback();

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  async function exportExcel() {
    setExporting(true);
    setExportError("");
    setExportError((await downloadExport(`/api/admin/walkins?${params}&format=xlsx`)) ?? "");
    setExporting(false);
  }

  // One reward per guest: on success, mark every row for that email as redeemed (or expired, if the server says so).
  async function redeem(w: WalkInRow) {
    const ok = await confirmAction({
      title: `Redeem the complimentary appetizer for ${w.firstName} ${w.lastName}?`,
      body: `${w.guestCode ? `Check their Guest ID is ${w.guestCode}. ` : ""}This can only be done once.`,
      action: "Redeem",
    });
    if (!ok) return;
    setRedeeming(w._id);
    try {
      const res = await staffFetch(`/api/admin/walkins/${w._id}/redeem`, { method: "PATCH" });
      const data = await res.json().catch(() => ({}));
      if (res.ok || res.status === 409) {
        const reward: WelcomeRewardStatus = data.reward === "expired" ? "expired" : "redeemed";
        setRows((rs) => rs.map((r) => (r.email === w.email ? { ...r, reward } : r)));
      }
      if (!res.ok) showError(data.message || "Couldn't redeem the reward. Please try again.");
    } catch {
      showError("Network error. Please try again.");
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
    staffFetch(`/api/admin/walkins?${params}`)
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
      <PageHeader
        title="Walk-ins"
        sub="Guests who checked in with the QR code."
        action={
          <button onClick={exportExcel} disabled={exporting} className={`${admin.btnOutline} w-full sm:w-auto`}>
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            {exporting ? "Preparing…" : "Export Excel"}
          </button>
        }
      />
      {exportError && <Notice tone="bad" role="alert" className="mb-6">{exportError}</Notice>}

      <RewardLookup
        onRedeemed={(guestId, kind) => setRows((rs) => rs.map((r) => (r.guestId === guestId ? { ...r, [kind]: "redeemed" } : r)))}
      />

      {/* On phones each line of filters scrolls sideways. The padding leaves room for the focus ring. */}
      <div className="mb-8 space-y-1">
        <div role="group" aria-label="Period" className={FILTERS}>
          {RANGE_KEYS.map((k) => (
            <Tag key={k} active={range === k} onClick={() => setRange(k)}>{RANGE_LABELS[k]}</Tag>
          ))}
        </div>
        <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div role="group" aria-label="Type of guest" className={FILTERS}>
            {TYPE_TAGS.map((t) => (
              <Tag key={t.key} active={type === t.key} onClick={() => setType(t.key)}>{t.label}</Tag>
            ))}
          </div>
          <input
            type="search"
            aria-label="Search walk-ins by name, email or phone"
            placeholder="Search name, email or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${admin.input} mt-1 w-full sm:mt-0 sm:w-72`}
          />
        </div>
      </div>

      <StatStrip
        stats={[
          { label: "Check-ins", value: stats ? stats.total ?? 0 : "–" },
          { label: "Unique guests", value: stats ? stats.uniqueGuests ?? 0 : "–" },
          { label: "New guests", value: stats ? stats.newGuests ?? 0 : "–" },
          { label: "Returning guests", value: stats ? stats.returningGuests ?? 0 : "–" },
        ]}
      />

      {error ? (
        <Notice tone="bad" role="alert">{error}</Notice>
      ) : !loading && rows.length === 0 ? (
        <EmptyState title="No walk-ins match these filters.">Try a longer period, or clear the search.</EmptyState>
      ) : (
        // While new results load, the old ones stay in place, dimmed. Placeholders only when there's nothing to keep.
        <table aria-busy={loading} className={`${admin.stackTable} transition-opacity duration-150 ${loading && rows.length ? "opacity-60" : ""}`}>
          <thead className={admin.stackHead}>
            <tr className={admin.thead}>
              <th className={admin.th}>When</th>
              <th className={admin.th}>Guest</th>
              <th className={admin.th}>Contact</th>
              <th className={admin.th}>Visits</th>
              <th className={admin.th}>Reward</th>
            </tr>
          </thead>
          <tbody className={admin.stackBody}>
            {rows.length === 0 ? (
              <SkeletonRows cols={5} label="Loading walk-ins…" />
            ) : (
              rows.map((w) => (
                <tr key={w._id} className={admin.stackRow}>
                  <td className={`${admin.stackTd} col-start-1 row-start-1 whitespace-nowrap`}>
                    <p className="text-base font-bold tabular-nums text-gray-950">{fmtTime(w.createdAt)}</p>
                    <p className="text-sm font-medium text-muted">{fmtDate(w.createdAt)}</p>
                  </td>
                  <td className={`${admin.stackTd} col-span-2`}>
                    <p className="text-base font-bold text-gray-950 [overflow-wrap:anywhere]">
                      {w.firstName} {w.lastName}{" "}
                      <span className="whitespace-nowrap text-sm font-medium text-muted">({ordinal(w.visitNumber)} visit)</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3">
                      {w.guestCode && <p className={`${admin.ref} !mt-0`}>{w.guestCode}</p>}
                      <button onClick={() => setHistoryFor(w)} className={admin.link}>Visit history</button>
                    </div>
                  </td>
                  <td className={`${admin.stackTd} col-span-2`}>
                    <p className={admin.phone}>{w.phone}</p>
                    <p className={`${admin.email} mt-0.5`}>{w.email}</p>
                  </td>
                  <td className={`${admin.stackTd} col-start-2 row-start-1 text-right xl:text-left`}>
                    {w.customerType === "returning"
                      ? <p className="text-sm font-medium text-muted">Returning</p>
                      : <p className="text-sm font-semibold text-gray-950">New</p>}
                    <p className="mt-0.5 text-sm font-medium text-gray-950">
                      {w.visits} {w.visits === 1 ? "visit" : "visits"}{w.hasBooked ? " · has reserved" : ""}
                    </p>
                  </td>
                  <td className={`${admin.stackTd} col-span-2 ${w.reward === "none" && w.birthdayReward === "none" ? "hidden xl:table-cell" : ""}`}>
                    {w.reward === "unclaimed" ? (
                      <button onClick={() => redeem(w)} disabled={redeeming === w._id} className={`${admin.btnOutline} mt-1 xl:mt-0`}>
                        {redeeming === w._id ? "Redeeming…" : "Redeem welcome appetizer"}
                      </button>
                    ) : w.reward === "redeemed" ? (
                      <p className="text-sm font-medium text-muted">Welcome appetizer redeemed</p>
                    ) : w.reward === "none" && w.birthdayReward === "none" ? (
                      <span className="text-muted">—</span>
                    ) : null}
                    <WelcomeRewardNote status={w.reward} validUntil={w.rewardValidUntil} />
                    <BirthdayReward
                      guestId={w.guestId}
                      name={`${w.firstName} ${w.lastName}`}
                      status={w.birthdayReward}
                      onRedeemed={(id) => setRows((rs) => rs.map((r) => (r.guestId === id ? { ...r, birthdayReward: "redeemed" } : r)))}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
      {historyFor && <VisitHistoryDialog walkIn={historyFor} onClose={closeHistory} />}
      {truncated && (
        <Notice tone="warn" className="mt-6">Showing the most recent 5,000 check-ins. Narrow the date range to see older entries.</Notice>
      )}
    </>
  );
}
