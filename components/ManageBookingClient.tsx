// components/ManageBookingClient.tsx
"use client";

import SiteShell from "@/components/site/SiteShell";
import { btnPrimary, cardCls, headingCls } from "@/lib/ui";
import { venueConfig } from "@/lib/venue.config";

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const formatTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

export default function ManageBookingClient({ booking, guest }: any) {
  const status = booking.status;
  // Guests can't cancel online: they message customer service, who cancel it in the dashboard.
  const waText = `Hi Indigo, I'd like to cancel my reservation ${booking.reference} (${booking.date} at ${booking.time}).`;
  const waLink = `https://wa.me/${venueConfig.whatsapp}?text=${encodeURIComponent(waText)}`;
  const waDisplay = venueConfig.phone.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3");

  const cancelled = status === "cancelled";
  const guestName = [guest.title, guest.firstName, guest.lastName].filter(Boolean).join(" ");
  const rows: [string, React.ReactNode][] = [
    ["Time", formatTime(booking.time)],
    ["Party", `${booking.partySize} ${booking.partySize === 1 ? "guest" : "guests"}`],
    ["Name", guestName],
    ["Reference", <span key="ref" className="select-all font-mono font-semibold tracking-wide text-indigo-900">{booking.reference}</span>],
  ];
  if (booking.specialRequests) rows.push(["Requests", booking.specialRequests]);

  return (
    <SiteShell>
      <section className={`${cardCls} max-w-[34rem] motion-safe:animate-fade-up`} aria-labelledby="manage-heading">
        <p className={`text-[0.9375rem] font-medium ${cancelled ? "text-red-700" : "text-muted"}`}>
          {cancelled ? "This booking has been cancelled." : "Your reservation"}
        </p>
        <h1 id="manage-heading" className={`${headingCls} mt-1 ${cancelled ? "line-through decoration-1" : ""}`}>{formatDate(booking.date)}</h1>

        <dl className="mt-6 divide-y divide-line border-y border-line text-[0.9375rem]">
          {rows.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[6.5rem_1fr] gap-3 py-3">
              <dt className="text-muted">{label}</dt>
              <dd className="min-w-0 break-words text-ink">{value}</dd>
            </div>
          ))}
        </dl>

        {!cancelled && (
          <>
            <p className="text-pretty mt-6 text-[0.9375rem] leading-relaxed text-ink">
              To cancel your reservation, please reach out to customer service on WhatsApp:{" "}
              <span className="whitespace-nowrap font-medium">{waDisplay}</span>
            </p>
            <a href={waLink} target="_blank" rel="noopener noreferrer" className={`${btnPrimary} mt-5 w-full`}>
              Message us on WhatsApp
            </a>
          </>
        )}
      </section>
    </SiteShell>
  );
}
