// components/ManageBookingClient.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { venueConfig } from "@/lib/venue.config";

export default function ManageBookingClient({ booking, guest, token }: any) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(booking.status);

  const handleCancel = async () => {
    if (!confirm("Are you sure you want to cancel this reservation? This cannot be undone.")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/bookings/manage/${token}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to cancel");
      setStatus("cancelled");
      router.refresh();
    } catch (err) {
      setError(`Something went wrong. Please call us at ${venueConfig.phone}.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-cream py-12 px-4 flex justify-center items-start">
      <div className="bg-surface rounded-card shadow-soft w-full max-w-lg overflow-hidden border border-line">
        <div className="bg-signature-gradient p-8 text-white">
          <p className="text-lavender-300 text-xs uppercase tracking-widest mb-1">Booking Reference</p>
          <h1 className="font-mono text-3xl font-bold">{booking.reference}</h1>
          {status === "cancelled" && <p className="mt-3 bg-red-500/30 px-3 py-1 rounded inline-block text-sm">Cancelled</p>}
        </div>

        <div className="p-8">
          <div className="grid grid-cols-2 gap-6 mb-8 text-sm">
            <div><p className="text-muted text-xs uppercase">Date</p><p className="font-medium">{booking.date}</p></div>
            <div><p className="text-muted text-xs uppercase">Time</p><p className="font-medium">{booking.time}</p></div>
            <div><p className="text-muted text-xs uppercase">Guests</p><p className="font-medium">{booking.partySize}</p></div>
            <div><p className="text-muted text-xs uppercase">Name</p><p className="font-medium">{guest.title} {guest.firstName} {guest.lastName}</p></div>
          </div>

          {booking.specialRequests && (
            <div className="bg-cream p-4 rounded-input mb-8">
              <p className="text-xs uppercase text-muted mb-1">Special Requests</p>
              <p className="text-sm">{booking.specialRequests}</p>
            </div>
          )}

          {error && <div className="bg-red-50 text-red-600 p-3 rounded-input mb-4 text-sm">{error}</div>}

          {status !== "cancelled" ? (
            <div className="space-y-3">
              <button onClick={handleCancel} disabled={loading} className="w-full border border-red-200 text-red-600 py-3 rounded-input font-medium hover:bg-red-50 transition-colors disabled:opacity-50">
                {loading ? "Cancelling..." : "Cancel Reservation"}
              </button>
              <p className="text-center text-xs text-muted">Free cancellation up to 24 hours before your reservation.</p>
            </div>
          ) : (
            <p className="text-center text-muted text-sm py-4">This booking has been cancelled.</p>
          )}
        </div>
      </div>
    </main>
  );
}