"use client";
// components/admin/ReviewsPanel.tsx — "Reviews" tab: private guest reviews from /review, newest first,
// with the average rating, a filter by stars, read/unread marks and CSV export.
import { useCallback, useEffect, useState } from "react";
import { admin } from "@/lib/adminUi";

type Review = {
  _id: string; name: string; rating: number; food: number | null; service: number | null; atmosphere: number | null;
  message: string; contact: string; contactType: "phone" | "email" | null; read: boolean; createdAt: string;
};
type Data = { average: number | null; total: number; unread: number; reviews: Review[] };
type StarFilter = "all" | 1 | 2 | 3 | 4 | 5;

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
const starText = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export default function ReviewsPanel() {
  const [stars, setStars] = useState<StarFilter>("all");
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<string | null>(null);

  const query = stars === "all" ? "" : `stars=${stars}`;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/reviews?${query}`, { cache: "no-store" });
      if (res.status === 401) { window.location.href = "/admin/login"; return; }
      if (!res.ok) throw new Error();
      setData(await res.json());
    } catch {
      setError("Couldn't load reviews. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => { load(); }, [load]);

  async function toggleRead(r: Review) {
    setSaving(r._id);
    try {
      const res = await fetch(`/api/admin/reviews/${r._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read: !r.read }),
      });
      if (res.status === 401) { window.location.href = "/admin/login"; return; }
      if (!res.ok) throw new Error();
      setData((d) => d && {
        ...d,
        unread: d.unread + (r.read ? 1 : -1),
        reviews: d.reviews.map((x) => (x._id === r._id ? { ...x, read: !r.read } : x)),
      });
    } catch {
      setError("Couldn't update that review. Please try again.");
    } finally {
      setSaving(null);
    }
  }

  const filters: StarFilter[] = ["all", 5, 4, 3, 2, 1];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className={admin.h2}>Reviews</h2>
          <p className={admin.sub}>Private reviews from the links page. Only staff can see these.</p>
        </div>
        <a href={`/api/admin/reviews?${query}${query ? "&" : ""}format=csv`} className={admin.btn}>Export CSV</a>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Average rating", value: data?.average != null ? `${data.average.toFixed(1)} / 5` : "–" },
          { label: "Total reviews", value: data?.total ?? 0 },
          { label: "Unread", value: data?.unread ?? 0 },
        ].map((s) => (
          <div key={s.label} className={`${admin.card} p-5`}>
            <p className={admin.statLabel}>{s.label}</p>
            <p className={admin.statValue}>{loading && !data ? "–" : s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by overall rating">
        {filters.map((f) => (
          <button key={f} type="button" onClick={() => setStars(f)} aria-pressed={stars === f} className={admin.chip(stars === f)}>
            {f === "all" ? "All" : `${f} ★`}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}

      <div className="space-y-3">
        {!loading && data && data.reviews.length === 0 && (
          <div className={`${admin.card} p-6 text-center text-sm font-semibold text-gray-800`}>No reviews here yet.</div>
        )}
        {data?.reviews.map((r) => (
          <article key={r._id} className={`${admin.card} p-5 ${r.read ? "" : "border-l-4 border-l-[#4C01A0]"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-base font-bold text-gray-950">
                  {!r.read && <span className="mr-2 rounded bg-[#4C01A0] px-1.5 py-0.5 text-xs font-bold text-white">New</span>}
                  {r.name}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-gray-800">{when(r.createdAt)}</p>
              </div>
              <button type="button" onClick={() => toggleRead(r)} disabled={saving === r._id} className={admin.btnOutline}>
                {r.read ? "Mark unread" : "Mark as read"}
              </button>
            </div>

            <p className="mt-3 text-lg tracking-wider text-[#B7791F]" aria-label={`Overall ${r.rating} out of 5`}>
              {starText(r.rating)}
            </p>
            {(r.food || r.service || r.atmosphere) && (
              <p className="mt-1 text-sm font-semibold text-gray-900">
                {[["Food", r.food], ["Service", r.service], ["Atmosphere", r.atmosphere]]
                  .filter(([, v]) => v)
                  .map(([k, v]) => `${k} ${v}/5`)
                  .join("   ")}
              </p>
            )}
            {r.message && <p className="mt-3 whitespace-pre-wrap text-[15px] font-medium leading-relaxed text-gray-950">{r.message}</p>}
            {r.contact && (
              <p className={`mt-3 ${r.contactType === "phone" ? admin.phone : admin.email}`}>{r.contact}</p>
            )}
          </article>
        ))}
        {loading && <p className="text-sm font-semibold text-gray-800">Loading…</p>}
      </div>
    </div>
  );
}
