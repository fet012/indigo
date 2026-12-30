// lib/rewards.ts — guest rewards (welcome appetizer, birthday dessert).
//   - Welcome: one per new walk-in guest (email and phone never seen before), valid for
//     WELCOME_REWARD_DAYS. Cards from before expiry dates existed have none and never expire.
//   - Birthday: one per guest per year, emailed on their birthday, valid for BIRTHDAY_REWARD_DAYS.
import { startOfLagosDay } from "./hours";

export const WELCOME_REWARD = "welcome_appetizer" as const;
/** Stored name from when the treat was an appetizer. Kept so existing claims still count; it's a dessert now. */
export const BIRTHDAY_REWARD = "birthday_appetizer" as const;

/** The welcome appetizer can be redeemed on the day it's issued and the 14 days after it. */
export const WELCOME_REWARD_DAYS = 14;

/** The birthday dessert can be redeemed on the birthday and the 7 days after it. */
export const BIRTHDAY_REWARD_DAYS = 7;

export type RewardStatus = "none" | "unclaimed" | "redeemed";
export type WelcomeRewardStatus = RewardStatus | "expired";

type Claim = { type: string; year?: number };

/** Last moment a welcome card issued now can be redeemed: end of its last day, Lagos time. */
export const welcomeRewardExpiry = (issuedAt: Date) =>
  new Date(startOfLagosDay(issuedAt.getTime()).getTime() + (WELCOME_REWARD_DAYS + 1) * 24 * 60 * 60 * 1000 - 1);

/** "12 January 2027" (Lagos), for issue and expiry dates on the card, in its email and in the dashboard. */
export const formatRewardDate = (date: Date | string) =>
  new Date(date).toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "long", year: "numeric" });

export function welcomeRewardStatus(
  guest?: { welcomeRewardUnlockedAt?: Date | null; welcomeRewardValidUntil?: Date | null; rewardsClaimed?: Claim[] } | null,
  now = new Date()
): WelcomeRewardStatus {
  if (!guest?.welcomeRewardUnlockedAt) return "none";
  if (guest.rewardsClaimed?.some((r) => r.type === WELCOME_REWARD)) return "redeemed";
  const until = guest.welcomeRewardValidUntil;
  return until && now.getTime() > new Date(until).getTime() ? "expired" : "unclaimed";
}

/** "none" outside the validity window, so staff only see it while it matters. */
export function birthdayRewardStatus(
  guest?: { birthdayReward?: { year: number; validUntil: Date | string } | null; rewardsClaimed?: Claim[] } | null,
  now = new Date()
): RewardStatus {
  const r = guest?.birthdayReward;
  if (!r || now.getTime() > new Date(r.validUntil).getTime()) return "none";
  return guest?.rewardsClaimed?.some((c) => c.type === BIRTHDAY_REWARD && c.year === r.year) ? "redeemed" : "unclaimed";
}
