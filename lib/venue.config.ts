// lib/venue.config.ts
export const venueConfig = {
  name: "Indigo by Fortys",
  address: "33 Akerele Rd, Surulere, Lagos (Rooftop)",
  phone: "0906 608 0011",
  email: "team@fortysgroup.com",
  
  // Hours (Using simple 24hr format, no timezone complexity)
  hours: {
    // Monday is closed (empty array)
    monday: [],
    // Tuesday to Sunday: 4:00 PM (16:00) to 11:30 PM (23:30)
    tuesday: { open: "16:00", close: "23:30" },
    wednesday: { open: "16:00", close: "23:30" },
    thursday: { open: "16:00", close: "23:30" },
    friday: { open: "16:00", close: "23:30" },
    saturday: { open: "16:00", close: "23:30" },
    sunday: { open: "16:00", close: "23:30" },
  },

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

  links: {
    menu: "/menu.pdf", // Update when you have the real link
    maps: "https://maps.google.com/?q=33+Akerele+Rd,+Surulere,+Lagos",
  }
};