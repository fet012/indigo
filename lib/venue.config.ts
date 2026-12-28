// lib/venue.config.ts
export const venueConfig = {
  name: "Indigo by Fortys",
  address: "33 Akerele Rd, Surulere, Lagos (Rooftop)",
  phone: "09024590000",
  // Customer-service WhatsApp, international format without "+" (wa.me links). Guests cancel here.
  whatsapp: "2349024590000",
  email: "team@fortysgroup.com",

  // Opening hours (Lagos time). null = closed. "24:00" = midnight at the end of the day.
  // Last seating = close − booking.durationMinutes (see lib/hours.ts).
  hours: {
    sunday: { open: "16:00", close: "24:00" },
    // TEMP TEST (28 Dec 2026): Monday open all day. To restore: delete the next line and uncomment "monday: null".
    monday: { open: "00:00", close: "24:00" },
    // monday: null,
    tuesday: { open: "16:00", close: "24:00" },
    wednesday: { open: "16:00", close: "24:00" },
    thursday: { open: "16:00", close: "24:00" },
    friday: { open: "16:00", close: "24:00" },
    saturday: { open: "16:00", close: "24:00" },
  } as Record<string, { open: string; close: string } | null>,

  // Booking Rules
  booking: {
    durationMinutes: 120,
    slotIntervalMinutes: 30,
    // TEMP TEST (28 Dec 2026): no minimum notice. To restore: delete the next line and uncomment the one after.
    minNoticeHours: 0,
    // minNoticeHours: 2, // Cannot book within 2 hours of now
    maxWindowDays: 30, // Can only book up to 30 days ahead
    maxPartySizeOnline: 6,
    // Max guests per day across all online bookings ("confirmed" + "seated"), regardless of time.
    // Staff bookings from the dashboard may go over it. Table size (poolSize) is still recorded
    // per booking for the floor plan, but no longer limits availability.
    dailyCapacity: 70,
  },

  // What's on, used in the 2-hour reminder email: "Don't forget, <event> is happening tonight."
  // A date entry wins over the weekly one. Nights with no entry get a general welcome line.
  events: {
    byDate: {} as Record<string, string>, // e.g. "2026-12-24": "our Christmas Eve DJ set"
    byWeekday: {} as Record<string, string>, // e.g. friday: "Live Band Night"
  },

  // Links page at "/". The menu is a separate static folder served by Apache (public_html/menu),
  // not part of this app: link to it with a plain <a>, never add a /menu route here.
  links: {
    menu: "/menu/",
    reserve: "/reservations",
    // Walk-in check-in. The links page shows this button only when opened with ?from=qr.
    rewards: "/welcome?venue=indigo",
    // Social icons on the links page. An empty string hides that icon.
    instagram: "https://instagram.com/indigobyfortys",
    tiktok: "https://www.tiktok.com/@indigobyfortys",
    x: "https://x.com/indigobyfortys",
    // Google review page. "Leave a review" opens it; old /review links redirect to the same
    // address in next.config.mjs, so change both together.
    review: "https://g.page/r/CeBx8hJqK79sEAE/review",
    maps: "https://maps.google.com/?q=33+Akerele+Rd,+Surulere,+Lagos",
  },

  // Pop-up on the links page ("/" only), shown once per day per device.
  artend: {
    enabled: true,
    label: "Coming soon to Indigo",
    title: "ARTEND",
    body: "Sip, paint and unwind. An evening of art and good drinks at Indigo by Fortys. Date to be announced.",
    cta: "Continue to Indigo",
  },
};
