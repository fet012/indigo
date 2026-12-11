// lib/rewards.ts — walk-in welcome reward (one free appetizer per new guest).
export const WELCOME_REWARD = "welcome_appetizer" as const;

export type RewardStatus = "none" | "unclaimed" | "redeemed";

export function welcomeRewardStatus(guest?: {
  welcomeRewardUnlockedAt?: Date | null;
  rewardsClaimed?: Array<{ type: string }>;
} | null): RewardStatus {
  if (!guest?.welcomeRewardUnlockedAt) return "none";
  return guest.rewardsClaimed?.some((r) => r.type === WELCOME_REWARD) ? "redeemed" : "unclaimed";
}
