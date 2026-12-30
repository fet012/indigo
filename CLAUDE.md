# Indigo Reservations — Project Context

## Stack
- Next.js 14 (App Router, TypeScript)
- MongoDB + Mongoose (Atlas)
- Tailwind CSS
- Resend (email)
- Hosted on cPanel as a Node.js app (`output: "standalone"`); cron jobs are cPanel crons.
- Fonts are self-hosted with `next/font` (`app/layout.tsx`); a Google Fonts `<link>` would be blocked by the CSP.

## Existing Structure
- `app/page.tsx` — links page at `/` (no redirect). "QR version" = `/?from=qr`, "normal version" = `/`.
  Solid indigo (`night` #18012E) + faint icon pattern (`components/links/pattern.ts`); no gradients/glows.
  Links live in `venueConfig.links` (empty social URL hides that icon). Button order (documented in the file):
  - Normal: View menu, Connect to Wi-Fi (disabled, "Available at Indigo"), Reserve a table, Leave a review,
    Indigo by Fortys merch (disabled, "Coming soon"),
    then "Visiting us? Scan the QR code at the entrance to earn rewards."
  - QR: Get your free appetizer (a "Welcome back, <name>" panel with "Not you?" on a known phone),
    View menu, Connect to Wi-Fi, Reserve a table, Leave a review, Indigo by Fortys merch (disabled, "Coming soon").
  - Desktop (1024px and up) is separate markup, `components/links/DesktopHome.tsx`: one screen with the bar photo, a solid name + hours
    panel, the next event, and one bar of buttons (`DesktopActions.tsx`: Reserve, menu, review; only the first is brass; QR puts the
    appetizer first and adds Wi-Fi). Below 1024px stays the vertical list, which the owner wants unchanged.
    Both layouts are in the HTML, so anything that sends or loads lives in one shared provider (`CheckIn.tsx`, `EventsProvider`).
  - Both: Upcoming events, social icons (Instagram, TikTok, X), Privacy.
  - QR version: for a phone that has checked in before, opening the page logs the visit (`CheckIn.tsx`, server rules
    below). The normal version never does. Never prefetch /welcome.
  - Modals use `components/links/Sheet.tsx` (portal to body, focus trap, page wrapper inert).
  - `/menu/` is a static folder served by Apache (public_html/menu), outside this app: plain `<a>`,
    **never add a /menu route**.
  - "Pourtrait" pop-up (first called ARTEND; `components/links/ArtendPopup.tsx`): only on `/`, once per day per device
    (`indigo_artend_seen` = phone's local date). Text + on/off: `venueConfig.artend`.
- `app/reservations/page.tsx` — 3-step booking flow (Date/Time → Details → Confirm).
  **Keeps its original look on purpose** (native date input, dropdowns): the owner rejected a redesign, don't restyle it.
  Its frame, step indicator and field classes live in `components/reservations/`, separate from the other pages.
- `app/api/bookings/route.ts` — POST creates a reservation via `createBooking()` in `lib/availability.ts`.
- `app/api/availability/route.ts` — GET returns `{ isFullyBooked, fitsParty, remaining, slots }`.
- `models/Booking.ts`, `models/Guest.ts`, `models/BookingDayLock.ts`

## Look and motion
- Guest pages except /reservations share `cardCls`, `headingCls`, `labelCls`, buttons and fields from `lib/ui.ts`. Labels are
  sentence case (no uppercase tracked labels), no gradients on panels, brass = progress/accent, indigo = action.
- The arch (the bar's lit niches) is the one recurring shape: cover, ARTEND, reward photo, `ArchCheck`, 404.
- Motion is CSS only (keyframes in `tailwind.config.ts`), always behind `motion-safe:` or with a `motion-reduce:` fallback:
  the cover sign lights up, ARTEND's stroke paints on (pop-up opens 0.9s after load), success arch draws. Everything else is short feedback. No animation library.
- Modals on guest pages use `Sheet` (`tone="porcelain"` for light panels); it stays mounted ~180ms to animate out.

## Capacity: daily headcount (no time blocks)
- Max `venueConfig.booking.dailyCapacity` (70) guests per date = sum of `partySize` over bookings with
  status "confirmed" or "seated" (`ACTIVE_STATUSES`). Cancelled / no-show / completed free their seats.
- Strictness: each booking transaction first writes that date's `BookingDayLock` doc, so concurrent
  bookings for one date serialise (write conflict → `withTransaction` retry) before re-summing.
- `poolSize` (2/4/6) is still stored per booking for the floor plan only.
- Staff "Stop online bookings" per date (for days filled via DMs/phone): `BookingDayLock.onlineClosed`,
  set via `PUT /api/admin/closures` (`setDayClosed()` in `lib/availability.ts`). Checked inside the
  booking transaction (race-safe). Public API reports a stopped day as `isFullyBooked`. Staff bookings unaffected.
- Tailwind only scans `lib/adminUi.ts` (admin) and `lib/ui.ts` (guest fields/buttons) from `lib/`;
  keep class strings there or in components, or they won't be generated.
- Booking confirmation "Add to Calendar" (`lib/calendar.ts`): Apple devices get the inline `.ics`
  (opens Calendar), others get a Google Calendar link.
- Guests cannot cancel online. `/manage/[token]` (linked from the confirmation screen and the
  confirmation email's "Click here to cancel your reservation") tells them to WhatsApp customer
  service (`venueConfig.whatsapp`); staff cancel in the dashboard. There is no guest cancel API.
- House rules: table held 30 min past booking time (grace period); bookings last 2h (`durationMinutes`).
- Staff "New reservation" (`POST /api/admin/bookings`, `components/admin/NewReservationDialog.tsx`)
  uses `enforceCapacity: false`: any party size/time, may exceed 70.
- `lib/venue.config.ts` — hours (Tue–Sun 16:00–24:00, Mon closed), table capacity, rules.
  `lib/hours.ts` derives slot times from it (last seating = close − duration); used by the
  availability API, booking API (server-side check) and the booking page.
- Birthday (day + month, optional) on bookings and walk-ins → `Guest.birthday`.
  Shared picker `components/BirthdayInput.tsx`, helpers/validation `lib/birthday.ts`.

## Production / security
- Rate limits (`lib/rateLimit.ts`, MongoDB-backed): bookings 15/10 min per IP + 5/h per email; walk-ins
  30/10 min per IP; staff login 20/15 min per IP + 10/15 min per email. IP = rightmost X-Forwarded-For;
  unknown IP is not IP-limited (avoids one shared bucket).
- Free-text fields use `text()`/`requiredText()` in `lib/validators.ts` (max length, no HTML tags).
  Output is still escaped everywhere (React, `escapeHtml` in emails, `lib/csv.ts` in exports).
- `SESSION_SECRET` is required in production (`lib/auth.ts` refuses all sessions without it).
- Guest forms (booking, walk-in, Wi-Fi) refuse obviously made-up emails such as example123@gmail.com (`lib/fakeEmail.ts`, checked in
  the form and in the API); staff bookings don't. Never show a sample email address in a form: guests copied it.
- Errors to clients are generic; details go to `console.error` only.
- SEO: share metadata in `app/layout.tsx` (image `public/images/og-share.jpg`, 1200×630),
  `app/robots.ts`, `app/sitemap.ts`. Admin, manage, welcome, unsubscribe are `noindex`.
- `next.config.mjs`: `output: "standalone"`, `images.unoptimized` (no sharp on cPanel), security headers.

## Email
- Send **every** email via `sendEmail()` in `lib/email.ts`: it appends the Unsubscribe button
  and List-Unsubscribe headers. `kind: "marketing"` (birthday, offers) skips `Guest.emailOptOut`;
  `kind: "transactional"` (confirmations) always sends.
- Unsubscribe links are HMAC-signed (`lib/unsubscribe.ts`, key = SESSION_SECRET); page `/unsubscribe`,
  API `POST /api/unsubscribe` (no GET, so link scanners can't unsubscribe). Links use `APP_URL`.

## Staff dashboard (`/admin`)
- Look (Dec 2026 redesign, plan and owner's decisions in `indigo-admin-overhaul-plan.md`): dark `night` sidebar with the white logo, white pages,
  thin lines instead of cards, no dark mode. System font (`font-admin`) only, never the guest display fonts (Cormorant). The owner rejected a plainer version.
- Classes in `lib/adminUi.ts`, colours `desk-*` in `tailwind.config.ts`. Solid purple (`admin.btn`) = the one main action in an area, everything else
  `btnOutline`. Brass = current tab and sign-in button, on dark only. Nothing under 14px, every control 44px tall, status colours always with the word.
  Phone / email / reference use `admin.phone|email|ref`.
- Lists use the `stack…` classes: one `<table>` that is a real table from 1280px (`xl`) and stacked blocks below it, with everything visible
  (dietary notes can be allergies: never hide them on phones). Phones show the three tabs in a dark header, no slide-out menu.
- Shared parts in `components/admin/`: `Dialog` (every window), `Feedback` (`useFeedback()`: `confirmAction`, `showError`; never use the browser's
  `confirm()` / `alert()`), `PageHeader`, `StatStrip`, `Notice`, `EmptyState`, `SkeletonRows`.
- Dashboard requests go through `staffFetch()` (`lib/staffFetch.ts`), never plain `fetch`: an expired login (401) opens the sign-in page. The exception
  is saving a New reservation, which shows a message instead so what was typed isn't lost.
- White logos: `public/images/logo-white.svg`, and `logo-white-mark.svg` without "By Fortys" for the phone header.
- Top search bar (`components/admin/GuestSearch.tsx`): suggestions from 2 letters by name, phone, email, reference or Guest ID
  (accents ignored); rules in `lib/guestSearch.ts`, `GET /api/admin/suggest?q=` → `suggestGuests()`. Picking a guest shows their
  reservations (`GET /api/admin/bookings?guest=`), or the Walk-ins tab if they have none; Enter searches the text (`?q=`).
- Staff passwords: `npm run seed:admin` (create) / `npm run seed:admin -- --reset` (reset password).
- `components/admin/ReservationsPanel.tsx` caches loaded days and prefetches ±1 day; today's list is
  server-rendered via `lib/adminBookings.ts` (also used by `GET /api/admin/bookings`).

- Reservations "Export data" (`components/admin/ExportDialog.tsx` → `GET /api/admin/export`, .xlsx): period, date field
  (reservation date or booking-made date), status, subscribed only. Filter rules shared in `lib/exportFilters.ts`.
- Walk-ins and Wi-Fi tabs mount (and fetch) the first time they are opened.
- Any route that calls `populate("guestId")` must import `@/models/Guest`, or it fails on a freshly started server.

- Walk-ins "Export Excel" (`GET /api/admin/walkins?format=xlsx`) follows the tab's filters. Both Excel exports use `lib/xlsx.ts`
  (server) and `lib/download.ts` (browser). Wi-Fi is still CSV.

## Speed (cPanel)
- Passenger stops the app after 2 to 3 idle minutes (measured 29 Dec 2026); waking it took 7 to 10s, versus ~1s awake. `GET /api/health` pings MongoDB:
  hit it every minute (cron-job.org). `instrumentation.ts` opens the DB connection at startup and creates missing
  indexes (`lib/indexes.ts`: add new models there; Mongoose's automatic index creation fails silently in this setup).
- Each query costs ~0.2s from the host: run independent queries with `Promise.all`, and don't make guests wait for email.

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
- Form limits, enforced in the API: only during opening hours (`openNight()`; else 403 `CLOSED`, and `/welcome` shows a notice
  instead of the form), and once per Lagos day per email and per phone. Same email again → success screen, not saved;
  same phone with another email → 409 `ALREADY_CHECKED_IN`, not saved.
- Recurring visits: each form check-in issues a 32-char device token, kept in an HttpOnly cookie for 400 days
  (`lib/walkinCookies.ts`; names and browser helpers in `lib/walkinDevice.ts`; also in localStorage for phones from before
  the cookie). Scanning the QR code (links page) or opening /welcome then POSTs `{ venue, returning: true }`, no form.
  "Not you?" = `DELETE /api/walkins`. Only the SHA-256 hash is stored (`Guest.deviceToken`, one device per guest: a new
  form check-in replaces it).
- What counts as a visit: check-ins only during opening hours, form or automatic (`openNight()` in `lib/hours.ts`; automatic ones
  otherwise get `closed: true`, nothing saved), and at most one per guest per day.
- Every visit = one `WalkIn` doc (automatic ones copy contact + consent from the guest's last one) +
  `Guest.visitHistory` entry + `visitCount` + 1.
- Walk-ins get exactly one email ever: the welcome reward card, on their first check-in.
- Basic IP rate limit (MongoDB-backed, `lib/rateLimit.ts`): 30 per 10 min per IP (venue Wi-Fi is shared).
- Consent is explicit (no default); store `consentAt` + `privacyVersion` (`lib/privacy.ts`).
  Bump `PRIVACY_POLICY_VERSION` whenever `/privacy` text changes.
- Staff view: "Walk-ins" tab in `components/admin/WalkInsPanel.tsx`, data from
  `app/api/admin/walkins/route.ts` (filter tags: date range + new/returning, search, `?format=xlsx`).
  Each row shows "(3rd visit)"; "Visit history" opens a dialog fed by `GET /api/admin/walkins/[id]/visits`.
- Reuse existing styling from `app/reservations/page.tsx` (Tailwind + indigo tokens).
## Feature: Welcome reward (walk-ins)
- One reward per email AND per phone number: a new email whose phone was already used (any walk-in,
  or another Guest) gets no reward.
- A walk-in whose email is not yet in `Guest` is a new guest: `Guest.welcomeRewardUnlockedAt` is set
  (in the upsert, so it's race-safe) and `/welcome` shows the "complimentary appetizer" claim ticket.
  Existing emails (walk-in or reservation) get the "Welcome back" screen.
- Valid for 14 days (`WELCOME_REWARD_DAYS` in `lib/rewards.ts`), until the end of the last day in Lagos: `Guest.welcomeRewardValidUntil`,
  set together with `welcomeRewardUnlockedAt`. Cards from before this have no expiry date and never expire. Expired cards show
  as "expired" in the dashboard and the redeem route refuses them.
- New guests are also emailed the reward (`sendWelcomeRewardEmail()` in `lib/email.ts`). Duplicate check-ins don't resend it.
  Kept as plain as the reservation confirmation so Gmail doesn't file it under Promotions: no images, no offer wording
  ("free", "complimentary"), code and expiry as text rows, plain-text version included. The photo is on the site only.
- Staff redeem from the Walk-ins tab → `PATCH /api/admin/walkins/[id]/redeem`, which pushes to
  `Guest.rewardsClaimed` only if no `welcome_appetizer` claim exists (one per guest). Helper: `lib/rewards.ts`.

- **Guest ID** (`Guest.guestCode`, first name + last 4 phone digits, "NGOZI-2222"; more digits if taken; `lib/guestCode.ts`, `lib/guestCodeStore.ts`): every
  walk-in guest has one, unique and permanent (older guests get theirs on their next check-in or birthday email). It is the
  most prominent thing in the birthday email and on the ticket, and a plain "Card code (Guest ID)" row in the welcome email. Staff type it in "Claim a reward" (Walk-ins tab,
  `GET /api/admin/rewards?code=`). `/api/walkins` returns it only to the guest who just unlocked the reward: never on
  "Welcome back", or typing someone else's email would reveal their ID.
- The welcome email is sent without awaiting it; the ID is already on the guest's screen.

## Feature: Guest Wi-Fi (links page, QR version)
- `components/links/WifiConnect.tsx` → `POST /api/wifi`. Form: first name, phone, email, required privacy
  consent (`consentAt` + `privacyVersion`), separate optional marketing opt-in. Saved to `models/WifiSignup.ts` only.
- **Fully separate from walk-ins and the appetizer**: never creates a WalkIn/Guest, never logs a visit,
  never affects reward eligibility. Do not link it to Guest.
- Device token (32 chars) in localStorage `indigo_wifi_token`, SHA-256 stored on `WifiSignup.deviceToken`.
  A valid Wi-Fi **or** walk-in token (`Guest.deviceToken`, read only) skips the form; nothing is written.
- `WIFI_NAME` / `WIFI_PASSWORD` env vars, read at request time, returned only by the API after success.
  Missing → the sheet says "Please ask our staff". Rate limit 30/10 min per IP.
- Admin "Wi-Fi" tab (`components/admin/WifiPanel.tsx`, `GET /api/admin/wifi`, `?format=csv`).

## Reviews (Google only)
- "Leave a review" opens the Google review page (`venueConfig.links.review`) in a new tab. `/review` redirects
  there too (`next.config.mjs`; keep both URLs the same). No review form, API, model or admin tab.

## Feature: Upcoming events (links page)
- `components/links/UpcomingEvents.tsx` fetches `/events/events.json` in the browser with no caching.
  `/events` is a static folder in public_html served by Apache, like `/menu`: **never add an /events route
  or a public/events folder**. Format: `[{"title":"","date":"YYYY-MM-DD","image":"/events/flyer.jpg","link":""}]`
  (date and link optional). Past dates hidden (Lagos). Missing/empty/invalid → "Nothing on the calendar yet."

## Feature: Thank-you email
- `sendThankYouEmail()` (`kind: "marketing"`), fired without awaiting from `PATCH /api/admin/bookings/[id]`
  when a booking's status changes to "completed" (not when it already was).
- `RESEND_API_KEY` and `EMAIL_FROM` come only from the environment; if either is missing, sends fail
  (logged with `console.error`).

## Feature: Birthday email + dessert
- The email says "Desserts with your next meal" (owner's wording: no "free", no "one") (an appetizer on cards emailed before 31 Dec 2026, so the dashboard says "birthday treat").
  The stored type is still `birthday_appetizer`; don't rename it. The welcome reward is still an appetizer.
- Email kept plain like the welcome one (no photo, no offer wording such as "free" or "gift") to stay out of Gmail's Promotions tab.
- `GET /api/cron/birthdays` (same `CRON_SECRET` auth as reminders, `lib/cron.ts`), run daily by a cPanel cron
  (e.g. 09:00). Emails guests whose `Guest.birthday` is today (`sendBirthdayEmail()`, `kind: "marketing"`,
  so unsubscribed guests are skipped). Never sent after the day itself (`CATCH_UP_DAYS = 0`, owner's request); run the cron
  several times a day to cover a missed run (one email per guest per year).
- Reward: one per guest per year (`Guest.birthdayReward { year, issuedAt, validUntil }`) and per phone number
  per year; valid on the birthday + 7 days (`BIRTHDAY_REWARD_DAYS` in `lib/rewards.ts`). 29 Feb → 28 Feb.
- Staff redeem with `components/admin/BirthdayReward.tsx` (Reservations + Walk-ins rows) →
  `PATCH /api/admin/guests/[id]/birthday-reward` → `rewardsClaimed` entry `{ type: "birthday_appetizer", year }`.

## Feature: 2-hour reminder email
- `GET /api/cron/reminders` (needs `CRON_SECRET`, as Bearer header or `?key=`), hit by a cPanel cron.
  Emails confirmed bookings starting within the next 2h with `reminderSent != true`; claims the
  booking before sending and releases it if the send fails.
  It asks guests who are no longer coming to call or WhatsApp `venueConfig.phone` (link opens WhatsApp with the reference filled in).
- "Tonight's event" text comes from `venueConfig.events` (by date, then weekday); optional.
