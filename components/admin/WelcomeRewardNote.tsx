import { formatRewardDate, type WelcomeRewardStatus } from "@/lib/rewards";

/** Expiry line for a welcome appetizer: when it expires (under the Redeem button), or that it has. */
export default function WelcomeRewardNote({ status, validUntil }: { status: WelcomeRewardStatus; validUntil?: string }) {
  if (!validUntil) return null; // older cards have no expiry date
  if (status === "expired") {
    return <p className="text-sm font-semibold text-red-800">Welcome appetizer expired on {formatRewardDate(validUntil)}</p>;
  }
  if (status !== "unclaimed") return null;
  return <p className="mt-1 text-sm font-medium text-muted">Expires {formatRewardDate(validUntil)}</p>;
}
