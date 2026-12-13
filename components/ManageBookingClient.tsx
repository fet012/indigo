// components/ManageBookingClient.tsx
"use client";

import { venueConfig } from "@/lib/venue.config";

export default function ManageBookingClient({ booking, guest }: any) {
  const status = booking.status;
  // Guests can't cancel online: they message customer service, who cancel it in the dashboard.
  const waText = `Hi Indigo, I'd like to cancel my reservation ${booking.reference} (${booking.date} at ${booking.time}).`;
  const waLink = `https://wa.me/${venueConfig.whatsapp}?text=${encodeURIComponent(waText)}`;
  const waDisplay = venueConfig.phone.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3");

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

          {status !== "cancelled" ? (
            <div className="rounded-input bg-cream p-5 text-center">
              <p className="text-sm text-ink">
                To cancel your reservation, please reach out to customer service on WhatsApp:{" "}
                <span className="font-medium">{waDisplay}</span>
              </p>
              <a href={waLink} target="_blank" rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-indigo-500 px-6 font-medium text-white transition-colors hover:bg-indigo-900">
                Message us on WhatsApp
              </a>
            </div>
          ) : (
            <p className="text-center text-muted text-sm py-4">This booking has been cancelled.</p>
          )}
        </div>
      </div>
    </main>
  );
}