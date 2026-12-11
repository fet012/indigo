# Indigo Reservations — Project Context

## Stack
- Next.js 14 (App Router, TypeScript)
- MongoDB + Mongoose (Atlas)
- Tailwind CSS
- Resend (email)
- Deployed on Vercel (with future cPanel migration)

## Existing Structure
- `app/reservations/page.tsx` — 3-step booking flow (Date/Time → Details → Confirm). `/` redirects here
  (307, in `next.config.mjs`) until a homepage exists.
- `app/api/bookings/route.ts` — POST creates a reservation via `createBooking()` in `lib/availability.ts`.
- `app/api/availability/route.ts` — GET returns `{ isFullyBooked, fitsParty, remaining, slots }`.
- `models/Booking.ts`, `models/Guest.ts`, `models/BookingDayLock.ts`

## Capacity: daily headcount (no time blocks)
- Max `venueConfig.booking.dailyCapacity` (70) guests per date = sum of `partySize` over bookings with
  status "confirmed" or "seated" (`ACTIVE_STATUSES`). Cancelled / no-show / completed free their seats.
- Strictness: each booking transaction first writes that date's `BookingDayLock` doc, so concurrent
  bookings for one date serialise (write conflict → `withTransaction` retry) before re-summing.
- `poolSize` (2/4/6) is still stored per booking for the floor plan only.
- Staff "New reservation" (`POST /api/admin/bookings`, `components/admin/NewReservationDialog.tsx`)
  uses `enforceCapacity: false`: any party size/time, may exceed 70.
- `lib/venue.config.ts` — hours (Tue–Sun 16:00–24:00, Mon closed), table capacity, rules.
  `lib/hours.ts` derives slot times from it (last seating = close − duration); used by the
  availability API, booking API (server-side check) and the booking page.
- Birthday (day + month, optional) on bookings and walk-ins → `Guest.birthday`.
  Shared picker `components/BirthdayInput.tsx`, helpers/validation `lib/birthday.ts`.

## Email
- Send **every** email via `sendEmail()` in `lib/email.ts`: it appends the Unsubscribe button
  and List-Unsubscribe headers. `kind: "marketing"` (birthday, offers) skips `Guest.emailOptOut`;
  `kind: "transactional"` (confirmations) always sends.
- Unsubscribe links are HMAC-signed (`lib/unsubscribe.ts`, key = SESSION_SECRET); page `/unsubscribe`,
  API `POST /api/unsubscribe` (no GET, so link scanners can't unsubscribe). Links use `APP_URL`.

## Staff dashboard (`/admin`)
- Original layout (sidebar, white cards, purple accents) but system font (`font-admin`) and
  high-contrast text; phone / email / reference use `admin.phone|email|ref`. Classes in `lib/adminUi.ts`.
  No guest-facing display fonts (Cormorant) in the dashboard.
- Top search bar: `GET /api/admin/bookings?q=` → `searchBookings()` (reference, email, phone; all dates).
- Staff passwords: `npm run seed:admin` (create) / `npm run seed:admin -- --reset` (reset password).
- `components/admin/ReservationsPanel.tsx` caches loaded days and prefetches ±1 day; today's list is
  server-rendered via `lib/adminBookings.ts` (also used by `GET /api/admin/bookings`).

## Scope: Indigo only
- This codebase serves **Indigo by Fortys** only (indigobyfortys.com).
- **Crobar by Fortys** (crobarlagos.com, walk-ins only, completely different design) will be a
  **separate codebase with its own database**. Do not add multi-brand logic here.
- Staff accounts are per-brand; Indigo staff never see Crobar data and vice versa.

## Feature: Walk-in Capture (built)
- URL: `/welcome?venue=indigo` (QR code destination). Form: `components/WalkInForm.tsx`.
- Fields: First Name, Last Name, Phone (required, country dropdown defaulting to Nigeria),
  **Email (required)**, Consent checkbox (required, links to `/privacy`).
- **Do NOT touch the Booking collection.** Walk-ins are separate (`models/WalkIn.ts`).
- One `WalkIn` document per visit; repeat customers = multiple docs with the same email.
- Each walk-in is linked to the shared `Guest` record by email (`firstWalkInAt`/`lastWalkInAt`).
- Phones are stored in E.164 via `lib/phone.ts` (shared by client and server).
- Duplicate guard: same phone + venue within 10 minutes → treated as success, not saved.
- Basic IP rate limit (MongoDB-backed, `lib/rateLimit.ts`): 30 per 10 min per IP (venue Wi-Fi is shared).
- Consent is explicit (no default); store `consentAt` + `privacyVersion` (`lib/privacy.ts`).
  Bump `PRIVACY_POLICY_VERSION` whenever `/privacy` text changes.
- Staff view: "Walk-ins" tab in `components/admin/WalkInsPanel.tsx`, data from
  `app/api/admin/walkins/route.ts` (filter tags: date range + new/returning, search, `?format=csv`).
- Reuse existing styling from `app/reservations/page.tsx` (Tailwind + indigo tokens).
## Feature: Welcome reward (walk-ins)
- A walk-in whose email is not yet in `Guest` is a new guest: `Guest.welcomeRewardUnlockedAt` is set
  (in the upsert, so it's race-safe) and `/welcome` shows the "complimentary appetizer" claim ticket.
  Existing emails (walk-in or reservation) get the "Welcome back" screen.
- Staff redeem from the Walk-ins tab → `PATCH /api/admin/walkins/[id]/redeem`, which pushes to
  `Guest.rewardsClaimed` only if no `welcome_appetizer` claim exists (one per guest). Helper: `lib/rewards.ts`.

## Feature: 2-hour reminder email
- `GET /api/cron/reminders` (needs `CRON_SECRET`, as Bearer header or `?key=`), hit by a cPanel cron.
  Emails confirmed bookings starting within the next 2h with `reminderSent != true`; claims the
  booking before sending and releases it if the send fails.
- "Tonight's event" text comes from `venueConfig.events` (by date, then weekday); optional.
