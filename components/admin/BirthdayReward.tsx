"use client";
// Birthday appetizer for one guest: a "Redeem" button while it's valid and unclaimed,
// "redeemed" once used, nothing otherwise. Used in the Reservations and Walk-ins tabs.
import { useState } from "react";
import { admin } from "@/lib/adminUi";
import type { RewardStatus } from "@/lib/rewards";

export default function BirthdayReward({
  guestId,
  name,
  status,
  onRedeemed,
}: {
  guestId?: string;
  name: string;
  status: RewardStatus;
  onRedeemed: (guestId: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  if (!guestId || status === "none") return null;

  if (status === "redeemed") {
    return <p className="mt-1 text-sm font-semibold text-gray-800">Birthday appetizer redeemed</p>;
  }

  async function redeem() {
    if (!guestId || !confirm(`Redeem the birthday appetizer for ${name}? This can only be done once.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/guests/${guestId}/birthday-reward`, { method: "PATCH" });
      const data = await res.json().catch(() => ({}));
      // 409 = already redeemed (e.g. by another staff member): show it as redeemed too.
      if (res.ok || res.status === 409) onRedeemed(guestId);
      if (!res.ok) alert(data.message || "Couldn't redeem the birthday appetizer. Please try again.");
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button onClick={redeem} disabled={busy} className={`${admin.btn} mt-2`}>
      {busy ? "Redeeming…" : "Redeem birthday appetizer"}
    </button>
  );
}
