// lib/dateRange.ts
// Date-range filter tags for the dashboard, computed in Lagos time (WAT, UTC+1, no DST)
// so "Today" means today at the venue regardless of where the server runs.
const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const RANGE_KEYS = ["today", "yesterday", "7d", "30d", "all"] as const;
export type RangeKey = (typeof RANGE_KEYS)[number];

export const RANGE_LABELS: Record<RangeKey, string> = {
  today: "Today",
  yesterday: "Yesterday",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  all: "All time",
};

export function parseRange(value: string | null): RangeKey {
  return (RANGE_KEYS as readonly string[]).includes(value ?? "") ? (value as RangeKey) : "today";
}

function startOfLagosDay(now: Date): number {
  const local = new Date(now.getTime() + LAGOS_OFFSET_MS);
  local.setUTCHours(0, 0, 0, 0);
  return local.getTime() - LAGOS_OFFSET_MS;
}

export function rangeBounds(range: RangeKey, now = new Date()): { from?: Date; to?: Date } {
  const today = startOfLagosDay(now);
  switch (range) {
    case "today":
      return { from: new Date(today) };
    case "yesterday":
      return { from: new Date(today - DAY_MS), to: new Date(today) };
    case "7d":
      return { from: new Date(today - 6 * DAY_MS) };
    case "30d":
      return { from: new Date(today - 29 * DAY_MS) };
    case "all":
      return {};
  }
}
