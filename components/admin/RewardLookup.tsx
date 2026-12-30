"use client";
// "Claim a reward": staff type the guest's ID (first name + last 4 phone digits), check the name, and redeem.
// Works for every guest whatever the date filters below are set to.
import { useState } from "react";
import { useFeedback } from "@/components/admin/Feedback";
import Notice from "@/components/admin/Notice";
import { admin } from "@/lib/adminUi";
import { formatGuestCode } from "@/lib/guestCode";
import type { RewardStatus, WelcomeRewardStatus } from "@/lib/rewards";
import WelcomeRewardNote from "@/components/admin/WelcomeRewardNote";
import BirthdayReward from "@/components/admin/BirthdayReward";

type Found = {
  guestId: string;
  walkInId?: string;
  guestCode: string;
  name: string;
  email: string;
  phone: string;
  reward: WelcomeRewardStatus;
  rewardValidUntil?: string;
  birthdayReward: RewardStatus;
};

export default function RewardLookup({ onRedeemed }: { onRedeemed: (guestId: string, kind: "reward" | "birthdayReward") => void }) {
  const { confirmAction } = useFeedback();
  const [code, setCode] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function find(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setFound(null);
    try {
      const res = await fetch(`/api/admin/rewards?code=${encodeURIComponent(code)}`, { cache: "no-store" });
      if (res.status === 401) { window.location.href = "/admin/login"; return; }
      const data = await res.json().catch(() => ({}));
      if (res.ok) setFound(data);
      else setError(data.message || "Something went wrong. Please try again.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function markRedeemed(kind: "reward" | "birthdayReward") {
    if (!found) return;
    setFound({ ...found, [kind]: "redeemed" });
    onRedeemed(found.guestId, kind);
  }

  async function redeemWelcome() {
    if (!found?.walkInId) return;
    if (!(await confirmAction({ title: `Redeem the welcome appetizer for ${found.name}?`, body: "This can only be done once.", action: "Redeem" }))) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/walkins/${found.walkInId}/redeem`, { method: "PATCH" });
      const data = await res.json().catch(() => ({}));
      // 409 = expired, or already redeemed (e.g. by another staff member): show that status.
      if (data.reward === "expired") setFound({ ...found, reward: "expired" });
      else if (res.ok || res.status === 409) markRedeemed("reward");
      if (!res.ok) setError(data.message || "Couldn't redeem the reward. Please try again.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${admin.card} mb-8 p-4 md:p-5`} aria-labelledby="claim-title">
      <h2 id="claim-title" className={admin.h3}>Claim a reward</h2>
      <form onSubmit={find} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Guest ID, e.g. NGOZI-2222"
          aria-label="Guest ID"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={60}
          className={`${admin.input} w-full uppercase placeholder:normal-case sm:w-64`}
        />
        <button type="submit" disabled={busy || !code.trim()} className={found ? admin.btnOutline : admin.btn}>{busy ? "Please wait…" : "Find guest"}</button>
      </form>
      {error && <Notice tone="bad" role="alert" className="mt-4">{error}</Notice>}
      {found && (
        <div role="status" className="mt-4 flex flex-col gap-3 border-t border-desk-line pt-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-base font-bold text-gray-950">{found.name}</p>
            <p className={admin.phone}>{found.phone}</p>
            <p className={admin.email}>{found.email}</p>
            <p className={admin.ref}>{formatGuestCode(found.guestCode)}</p>
          </div>
          <div>
            {found.reward === "unclaimed" && (
              <button type="button" onClick={redeemWelcome} disabled={busy} className={admin.btn}>Redeem welcome appetizer</button>
            )}
            <WelcomeRewardNote status={found.reward} validUntil={found.rewardValidUntil} />
            {found.reward === "redeemed" && <p className="text-sm font-medium text-muted">Welcome appetizer already redeemed</p>}
            <BirthdayReward main guestId={found.guestId} name={found.name} status={found.birthdayReward} onRedeemed={() => markRedeemed("birthdayReward")} />
            {found.reward === "none" && found.birthdayReward === "none" && (
              <p className="text-sm font-medium text-muted">This guest has no reward to claim.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
