// lib/venue.config.ts
export const venueConfig = {
  name: "Indigo by Fortys",
  address: "33 Akerele Rd, Surulere, Lagos (Rooftop)",
  phone: "0906 608 0011",
  email: "team@fortysgroup.com",

  // Opening hours (Lagos time). null = closed. "24:00" = midnight at the end of the day.
  // Last seating = close − booking.durationMinutes (see lib/hours.ts).
  hours: {
    sunday: { open: "16:00", close: "24:00" },
    monday: null,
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
    minNoticeHours: 2, // Cannot book within 2 hours of now
    maxWindowDays: 30, // Can only book up to 30 days ahead
    maxPartySizeOnline: 6,
  },

  // Table Pools (No seating area selection, just capacity matching)
  tables: {
    pool2: 6, // 6 tables for parties of 1-2
    pool4: 8, // 8 tables for parties of 3-4
    pool6: 3, // 3 tables for parties of 5-6
  },

  // What's on, used in the 2-hour reminder email: "Don't forget, <event> is happening tonight."
  // A date entry wins over the weekly one. Nights with no entry get a general welcome line.
  events: {
    byDate: {} as Record<string, string>, // e.g. "2026-12-24": "our Christmas Eve DJ set"
    byWeekday: {} as Record<string, string>, // e.g. friday: "Live Band Night"
  },

  links: {
    menu: "/menu.pdf", // Update when you have the real link
    maps: "https://maps.google.com/?q=33+Akerele+Rd,+Surulere,+Lagos",
  },
};
