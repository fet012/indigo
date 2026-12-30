"use client";
// Birthday treat for one guest (a dessert; an appetizer on cards emailed before 31 Dec 2026): a "Redeem" button while it's valid and unclaimed,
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
    return <p className="mt-1 text-sm font-semibold text-gray-800">Birthday treat redeemed</p>;
  }

  async function redeem() {
    if (!guestId || !confirm(`Redeem the birthday treat for ${name}? This can only be done once.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/guests/${guestId}/birthday-reward`, { method: "PATCH" });
      const data = await res.json().catch(() => ({}));
      // 409 = already redeemed (e.g. by another staff member): show it as redeemed too.
      if (res.ok || res.status === 409) onRedeemed(guestId);
      if (!res.ok) alert(data.message || "Couldn't redeem the birthday treat. Please try again.");
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button onClick={redeem} disabled={busy} className={`${admin.btn} mt-2`}>
      {busy ? "Redeeming…" : "Redeem birthday treat"}
    </button>
  );
}
