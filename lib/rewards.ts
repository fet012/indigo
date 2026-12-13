// lib/rewards.ts — guest rewards (free appetizers).
//   - Welcome: one per new walk-in guest (email and phone never seen before). Never expires.
//   - Birthday: one per guest per year, emailed on their birthday, valid for BIRTHDAY_REWARD_DAYS.
export const WELCOME_REWARD = "welcome_appetizer" as const;
export const BIRTHDAY_REWARD = "birthday_appetizer" as const;

/** The birthday appetizer can be redeemed on the birthday and the 7 days after it. */
export const BIRTHDAY_REWARD_DAYS = 7;

export type RewardStatus = "none" | "unclaimed" | "redeemed";

type Claim = { type: string; year?: number };

export function welcomeRewardStatus(guest?: {
  welcomeRewardUnlockedAt?: Date | null;
  rewardsClaimed?: Claim[];
} | null): RewardStatus {
  if (!guest?.welcomeRewardUnlockedAt) return "none";
  return guest.rewardsClaimed?.some((r) => r.type === WELCOME_REWARD) ? "redeemed" : "unclaimed";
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
