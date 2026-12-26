# Crobar platform: build brief

**For:** a new Claude Code session starting in an empty folder, plus the owner who will review it.
**Written:** 24 December 2026, after reading the full Indigo by Fortys codebase (Next.js 14, MongoDB, Resend, cPanel) and the live Crobar menu at https://crobarlagos.com/menu.
**You will not see Indigo's code.** This brief describes everything worth reusing and includes short excerpts where the details matter.

Conventions used in this brief:
- **Unconfirmed** means I could not verify it from code, the live site or an official source. Do not treat it as fact. Ask the owner.
- Indigo file paths (for example `lib/email.ts`) point to the Indigo repo. They are there so the owner can check each finding.
- No addresses, opening hours, prices, phone numbers or social handles are given for Crobar, because none were confirmed. They go in `lib/venue.config.ts` as `null` until the owner supplies them.

---

## 1. Summary

**What we are building.** One mobile web app for Crobar, "The 12–12 Sports Bar" in Lagos. It replaces the menu at the root of crobarlagos.com with a links page; the menu stays at `/menu/`. A guest scans one QR code at the entrance. They pick their team, design a shirt with their name and number, and leave their contact details. They then get a welcome email and an email on every day their team plays, with the kick-off time in Lagos. Later the app gives them reasons to come in on quiet days. When they scan again they skip the form and the visit is recorded. Staff use a dashboard with members by team, visits, upcoming matches, email status, the jersey draw and exports.

**For whom.** (1) Football fans who walk in on match days. (2) Crobar staff and management, who need to fill the room on non-match days.

**The business problem.** Crobar is full on match days and close to empty on other days. Match days bring the guests in; the platform's job is to capture them and give them reasons to come back on the other days.

**How we will know it works.** The targets below are proposals for the owner to confirm. Measure them from the admin dashboard.

| Measure | How it's counted | Proposed target (owner to confirm) |
|---|---|---|
| Capture rate | New members from the QR code per match day ÷ the staff headcount estimate for that day | ≥ 30% by week 4 |
| Return rate | % of members with a second recorded visit within 30 days of joining | ≥ 25% |
| Quiet-day lift | Recorded visits on days with no fixture for any member's team, compared with the first 4 weeks after launch | +20% by month 3 |
| Match-day email health | Delivered ÷ sent, unsubscribes per send, spam complaints | ≥ 98% delivered, < 1% unsubscribes, < 0.1% complaints |
| Match-day pull | Members who get a match-day email and record a visit that same Lagos day | Track it from launch; set the target after 4 weeks |

---

## 2. Feature table: Indigo → Crobar

The owner's starting view was: keep the single QR entry, returning-guest recognition, admin, reviews, events, Wi-Fi and unsubscribe; adapt the appetizer, events and menu; drop fine-dining styling, the voucher with its expiry reminders, and reservations. Where the code suggested otherwise, the **Why** column says so.

| Feature | How Indigo does it (files) | Crobar | Why |
|---|---|---|---|
| Links page at `/` | `app/page.tsx`. Two versions: `/?from=qr` (at the venue) and `/` (normal). Solid background with a faint icon pattern (`components/links/pattern.ts`). Buttons are built from `venueConfig.links`. | **Adapt** | Same idea, Crobar design. The QR version also checks returning guests in automatically (see the next row). |
| Single QR entry | The QR code points to `/?from=qr`. The guest then taps "Get your free appetizer", which goes to a second page, `/welcome?venue=indigo` (`app/welcome/page.tsx`). | **Keep, simplify** | Indigo needs two hops: links page, then the form. Crobar's main flow puts sign-up in one place (`/join`, reached by the main button), and a returning device is checked in on the links page itself. |
| Walk-in capture form | `components/WalkInForm.tsx` → `POST /api/walkins` (`app/api/walkins/route.ts`). Fields: first name, last name, phone (country picker), email, optional birthday, required consent. | **Adapt** | Becomes the join flow. Adds team, shirt name and shirt number, an age confirmation and a separate marketing opt-in. Birthday is dropped for v1. |
| Returning-guest recognition | A 32-character token (`lib/tokens.ts`) is kept in localStorage as `indigo_walkin_token`. Only its SHA-256 is stored (`Guest.deviceToken`, unique sparse index). One device per guest: a new device replaces the old one. | **Keep, improve** | Proven and private. Changes: allow up to 3 devices per member, and count one visit per Lagos day instead of using a 10-minute duplicate window. |
| Visit log | Each visit is one `WalkIn` document that copies name, phone, email and consent from the last visit (`tokenCheckIn` in `app/api/walkins/route.ts`), plus `Guest.visitHistory[]` and `visitCount`. | **Adapt** | Store a lean `Visit` that only references the member. Copying contact details into every visit duplicates personal data and makes deletion harder. |
| Welcome appetizer, claim ticket, staff redeem | `Guest.welcomeRewardUnlockedAt`, one per email and per phone. `ClaimTicket` in `WalkInForm.tsx` (gradient ticket). `PATCH /api/admin/walkins/[id]/redeem`, `lib/rewards.ts`. | **Drop → jersey draw** | Replaced by one draw entry per member (one per phone as well). The draw stays hidden until the Lagos permit is confirmed (section 11). |
| Appetizer "expiry reminders" | **These don't exist in Indigo.** The welcome appetizer never expires. The birthday appetizer has `validUntil`, but no reminder email is ever sent (`app/api/cron/birthdays/route.ts`, `lib/rewards.ts`). | **Drop** (nothing to port) | Noted so the new session doesn't look for them. |
| Birthday email and appetizer | Daily cron `GET /api/cron/birthdays`, one per guest and per phone per year, 2-day catch-up, 29 Feb → 28 Feb. `components/BirthdayInput.tsx`, `lib/birthday.ts`. | **Drop for v1** (possible later) | Birthdays are a good quiet-day reason, but they lengthen the door form. Add later as an optional field on the preferences page. |
| Table reservations | 3-step booking (`app/reservations/page.tsx`, 644 lines), daily headcount capacity with `BookingDayLock` transactions (`lib/availability.ts`), manage page, `.ics`, staff bookings, day closures. | **Drop** | Crobar is walk-in. For groups on big match days, add a "Bringing a group? Message us" button that links to Crobar's WhatsApp (number **Unconfirmed**). No booking system. |
| 2-hour booking reminder | `GET /api/cron/reminders`. Claims each booking before sending and releases the claim if the send fails. | **Drop feature, keep pattern** | The claim-before-send pattern is exactly what the match-day sender needs (section 7). |
| Thank-you email | Sent when staff mark a booking "completed" (`app/api/admin/bookings/[id]/route.ts`). | **Drop** | Tied to bookings. |
| Menu | `venueConfig.links.menu = "/menu/"`, a plain `<a>`. `/menu/` is a static folder in `public_html` served by Apache, never a Next.js route. | **Keep** | Crobar's menu already lives at `/menu/` (its HTML references `/menu/crobar-logo.png` and `/menu/img/…`). Never add a `/menu` route. |
| Wi-Fi | A separate form and collection: `components/links/WifiConnect.tsx` → `POST /api/wifi` → `models/WifiSignup.ts` (name, phone, email, consent, marketing opt-in). Deliberately never linked to `Guest`. Password from the `WIFI_NAME` / `WIFI_PASSWORD` env vars. | **Keep access, drop the separate form** | Indigo asks for the same details twice, in two forms, and stores them twice. The Wi-Fi marketing opt-ins are never used: nothing emails `WifiSignup` and unsubscribe only updates `Guest`. At Crobar, joining shows the Wi-Fi details; a recognised device sees them again. One form, one record. |
| Reviews | `/review` → `POST /api/reviews` → `models/Review.ts`. Overall rating required; food, service and atmosphere optional; message ≤ 1000; optional contact; honeypot; 5 per 10 min per IP. Staff-only, with an optional Google review link for everyone (no rating-gated requests). | **Keep, adapt categories** | Categories become Food & drinks, Screens & sound, Service, Vibe. |
| Events | `components/links/UpcomingEvents.tsx` reads `/events/events.json`, a static Apache folder. Flyer carousel and full-size sheet. | **Adapt** | Becomes **What's on**: fixtures from the database plus quiet-day "Nights" that staff manage in admin. A JSON file on Apache can't drive emails or the dashboard. |
| ARTEND pop-up | `components/links/ArtendPopup.tsx`, once per day per device. | **Drop** | A one-off Indigo campaign. |
| Photos button and gallery | `components/links/PhotosButton.tsx`, `components/site/GalleryLightbox.tsx`, `lib/gallery.ts`. | **Drop for v1** | Crobar venue photos are **Unconfirmed**. Only food photos exist on the menu. |
| Merch (disabled) | A disabled button with a "Coming soon" tag on the links page. | **Drop** | Not in scope. |
| Admin dashboard | `/admin`, `components/admin/AdminDashboard.tsx`. Sidebar tabs: Reservations, Walk-ins, Wi-Fi, Reviews. Login with JWT cookie (`lib/auth.ts`), bcrypt, rate limits, `npm run seed:admin`. | **Keep, adapt** | Tabs: Members, Visits, Matches, Emails, Draw, Nights, Reviews, Settings. **Enforce roles:** Indigo defines `admin` and `host` but never checks them. `role` is only written at login (`app/api/auth/login/route.ts:45`). |
| Exports | CSV with formula-safe cells (`lib/csv.ts`). Excel export with phone and reference stored as text (`app/api/admin/export/route.ts`, exceljs). | **Keep** | Member export as `.xlsx`, phone as text. Admin role only. |
| Email sending | `sendEmail()` in `lib/email.ts` wraps Resend: 8 s timeout, never throws, skips unsubscribed guests for `kind: "marketing"`, adds List-Unsubscribe headers, writes `email-errors.log`. | **Keep, fix** | Remove the hardcoded BCC on every email and the hardcoded reply-to. Log sends to a database collection instead of a file. Add batching for match-day sends. |
| Unsubscribe | HMAC-signed, non-expiring token (`lib/unsubscribe.ts`), `/unsubscribe` page, `POST /api/unsubscribe` (no GET, so link scanners can't unsubscribe anyone). | **Keep, extend** | Grows into a preferences page: change team, match-day emails on/off, Nights on/off, all off, delete my data. |
| Rate limiting | MongoDB fixed-window counters with a TTL index (`lib/rateLimit.ts`, `models/RateLimit.ts`). Rightmost X-Forwarded-For; unknown IP is not limited. Keys are hashed. | **Keep** | Works on cPanel without Redis. |
| Validation | zod plus `text()` / `requiredText()` (max length, no HTML, no control characters) in `lib/validators.ts`. Phones in E.164 via `lib/phone.ts` (libphonenumber-js, Nigeria first). | **Keep** | |
| Privacy versioning | `PRIVACY_POLICY_VERSION` in `lib/privacy.ts`, stored with every consent. | **Keep** | The privacy page itself is a placeholder (`app/privacy/page.tsx:2`: "GENERIC PLACEHOLDER — have this reviewed before launch"). Crobar needs real, reviewed text plus draw rules. |
| Security headers | CSP and others in `next.config.mjs`, `output: "standalone"`, `images.unoptimized`. | **Keep, tighten** | Remove `'unsafe-eval'` from `script-src` in production and test that nothing breaks. |
| Self-hosted fonts | `next/font/google` in `app/layout.tsx`. A Google Fonts `<link>` is blocked by the CSP. | **Keep** | See section 3. |
| `venue` field and enum | `WalkIn.venue` is an enum with a single value, `["indigo"]`; `?venue=` is ignored. | **Drop** | One brand per codebase. No multi-venue fields. |

---

## 3. Design direction (the most important section)

### 3.1 What Crobar's own files say

Source: the HTML and inline CSS of https://crobarlagos.com/menu, read on 24 December 2026. The `crobar-reference/` folder was not available; the owner pointed to the live menu instead.

**Important context:** the live Crobar menu is a re-skin of Indigo's menu template. Its CSS variables are still named `--purple` and `--plum`, but now hold gold values, and one block still has Indigo's lavender (`#CDB8EE`) and a plum shadow. That is why Crobar risks looking like "a recoloured Indigo". Take Crobar's **colours and logo** from it. Do not take its layout patterns: small spaced-out caps labels, italic serif titles and centred hairline rules.

**Colours (exact, from `:root` in the menu's CSS):**

| Token in this app | Hex | Crobar CSS variable | Use |
|---|---|---|---|
| `pitch` | `#0B2A1E` | `--bg` and `<meta name="theme-color">` | Page background, button text on gold |
| `pitch-deep` (new) | `#071C14` | — (derived: `pitch` darkened) | Scoreboard strips, the jersey stage |
| `turf` | `#11382A` | `--card` | Raised surfaces: sheets, inputs |
| `turf-2` | `#0F3123` | `--white` (misnamed in their CSS) | Chips, the selected row background |
| `line` | `#2D5641` | `--line` | Hairlines, input borders, pitch markings |
| `cream` | `#F4EBD6` | `--ink` | Main text |
| `sage` | `#AEBFB2` | `--muted` | Secondary text |
| `gold` | `#D9A441` | `--purple` (misnamed) | Primary buttons, kick-off times, focus rings, the logo colour |
| `gold-2` | `#C9A35C` | `--plum` (misnamed) | Hover and pressed state of gold, secondary accents |
| `flag` (new) | `#F08A6E` | — | Error text and borders only (about 6:1 on `pitch`) |

Contrast checks (WCAG relative luminance): cream on pitch ≈ 12.8:1, sage on pitch ≈ 7.8:1, gold on pitch ≈ 6.8:1, and pitch on gold ≈ 6.8:1. All pass AA for normal text.
Do **not** carry over `#CDB8EE` (lavender) or `rgba(34,6,56,.18)` (plum shadow). They are Indigo leftovers.

**Background pattern (Crobar's own, from the menu `body` CSS).** Keep it exactly: a 72×72 tile with two concentric circles (r 10 and r 5 at 18,18) and a diamond (centre 54,54), drawn with stroke `#D9A441` at opacity `.06`, width 1.2. The circles echo the logo's arcs and a snooker ball.
```css
background:#0B2A1E url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72'%3E%3Cg fill='none' stroke='%23D9A441' stroke-opacity='.06' stroke-width='1.2'%3E%3Ccircle cx='18' cy='18' r='10'/%3E%3Ccircle cx='18' cy='18' r='5'/%3E%3Cpath d='M54 46l8 8-8 8-8-8z'/%3E%3C/g%3E%3C/svg%3E") repeat;
```

**Fonts in Crobar's files:**
```html
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,500&family=Jost:wght@300;400;500;600&display=swap" rel="stylesheet">
```
```css
--serif:"Cormorant Garamond", Georgia, "Times New Roman", serif;
--sans:"Jost", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
```
- **Jost** (300, 400, 500, 600): body text, from Google Fonts.
- **Cormorant Garamond** (600, 700, italic 500): display text. **This is Indigo's fine-dining display face** (Indigo's `app/layout.tsx` loads it too). It is in Crobar's menu only because the menu was cloned from Indigo.
- **Roboto appears only as a fallback** inside Crobar's `--sans` stack. It is never loaded or used as the main font. I'm flagging it as you asked (Open question 2). This app removes it from every stack.

**Logo:** `https://crobarlagos.com/menu/crobar-logo.png`, a 362×300 transparent PNG (about 91 KB). Gold concentric "C" arcs wrap a lowercase, hand-drawn "crobar." wordmark, with "THE 12–12 SPORTS BAR" in very small white capitals underneath. The menu shows it at 118 px tall, centred, on `#0B2A1E`, and also uses it as the favicon and og:image.

**Photos:** the menu uses 480×480 square JPEGs in `/menu/img/` (for example `chicken-wings.jpg`, about 34 KB). They are close, slightly overhead shots of food on white plates in natural daylight, warm tones, no people. There are 12 photos, all food or drinks. **No photos of the venue, screens or snooker table exist** on the site (Unconfirmed whether the owner has some).

### 3.2 Brand rules for the app

**Logo rules**
- Use the PNG as supplied. Never recolour, stretch, outline or add a shadow.
- Only on `pitch` (`#0B2A1E`) or `pitch-deep`. Never on gold, cream, team colours or photos.
- Minimum height **96 px** on screen, so the white tagline stays legible. Below that, use the wordmark area cropped without the tagline (ask for this file: Open question 13).
- Clear space on every side ≥ 25% of the logo's height.
- Favicon and app icon: the full logo is too detailed at 32 px. Until a mark-only file arrives, use a 512×512 `pitch` square with the logo centred at 80% (generate `app/icon.png` and `app/apple-icon.png`).
- Ask for an SVG or vector version (Open question 13).

**Photo style**
- Use the existing menu food photos only where food is the subject (Nights cards, for example "Wings & snooker Wednesday"). Square crop, 4 px radius, no filters.
- No stock photos of crowds or stadiums. No player images, club crests or kit-maker logos anywhere.
- Until real venue photos exist, use drawn SVG motifs (below) instead of photos.

**Typography.** Crobar's body face stays; the display face changes. This needs the owner's OK (Open question 2).
- **Jost**, from Crobar's files: body and UI. Load it from `next/font/google` as a **variable font** (one file covers 300–600).
- **Big Shoulders Display** 800 and 900 (Google Fonts, OFL): headlines, scoreboard numbers and kick-off times. It is condensed and athletic, with a stadium-signage feel, and nothing like Indigo.
- **Graduate** 400 (Google Fonts, OFL): **shirt lettering only**, meaning the name and number on the jersey preview and in emails. Its block collegiate letters read as jersey print.
- **Cormorant Garamond: do not use** in the app. It is Indigo's voice.
- **Never Roboto. Never `system-ui` or bare `sans-serif` as the main font.** Android renders those (and Arial) as Roboto. Rules:
  - Self-host all three faces with `next/font/google` and `display: "block"` (preloaded, latin subset only, so the block period is normally under 300 ms).
  - Fallback stacks contain no Roboto and no system-ui: `var(--font-jost), "Century Gothic", "Avenir Next", "Trebuchet MS", sans-serif`, `var(--font-shoulders), Impact, "Arial Narrow", sans-serif` and `var(--font-graduate), "Rockwell", serif`.
  - The admin dashboard uses Jost too. Indigo's admin uses `system-ui … Roboto` (`tailwind.config.ts`, `fontFamily.admin`); do not copy that.

**Type scale (mobile first, 360–430 px wide; at ≥ 768 px multiply display sizes by 1.25)**

| Role | Font | Size / line height | Weight | Notes |
|---|---|---|---|---|
| Hero | Big Shoulders Display | 56 / 0.92 | 900 | Uppercase allowed here only; letter-spacing −0.01em |
| H1 | Big Shoulders Display | 40 / 1.0 | 800 | |
| H2 | Big Shoulders Display | 28 / 1.05 | 800 | |
| Scoreboard numbers (kick-off times, visit counts) | Big Shoulders Display | 32 / 1 | 800 | `font-variant-numeric: tabular-nums` |
| Body L | Jost | 18 / 1.5 | 400 | |
| Body | Jost | 16 / 1.55 | 400 | Inputs at 16 px minimum (stops iOS from zooming) |
| Small | Jost | 14 / 1.45 | 400 | |
| Legal | Jost | 13 / 1.45 | 400 | Never smaller |
| Button | Jost | 17 / 1 | 600 | Sentence case, no letter-spacing |
| Shirt name | Graduate | 22–30 (auto-fit) | 400 | Uppercase, letter-spacing 0.06em |
| Shirt number | Graduate | 120 | 400 | |

**Spacing, layout and shape**
- 4 px base. Scale: 4, 8, 12, 16, 24, 32, 48, 64.
- Page side padding 20 px. Content width: 440 px on the links page, 520 px on forms. Admin is fluid to 1280 px.
- Radii: **4 px** for panels and photos (from Crobar's `.card`); **999 px** for buttons and chips (from Crobar's `.btn` and `.chips`); **0** for scoreboard strips.
- Tap targets ≥ 48 px. Primary buttons are 56 px tall and full width on mobile.
- Avoid the generic look:
  - No grid of identical rounded cards. Each screen mixes three distinct shapes: a squared scoreboard strip, list rows split by 1 px `line` hairlines, and the jersey stage.
  - No gradient washes, no glows, no glassmorphism.
  - **No small all-caps labels above headings** (Crobar's menu has them as `.kicker`; drop them).
  - No fade-up on every section (Indigo's `animate-fade-up` is used on whole pages and cards; drop it).

**Motifs, so it reads as a match night and a snooker bar rather than a restaurant**
1. **Pitch markings.** Behind the links page hero there is one static SVG: the halfway line and centre circle in `line` (`#2D5641`), 1.5 px, cropped by the screen edges. It is drawn, not a gradient.
2. **Scoreboard strip.** A full-bleed `pitch-deep` band, square corners, showing the next screened match: `ARS  v  CHE` in Big Shoulders 800 (cream), the kick-off `6:30PM` in gold, and the competition in sage Jost 14. Under 3-letter codes, or when a name is long, show the short team name.
3. **Shirt lettering.** Graduate, used only for shirt names and numbers. Everywhere else it is absent, so the moment stays special.
4. **Snooker.** The concentric-circle pattern is the ball. Quiet-day Nights use a "rack" divider: 15 small circles in a triangle, as an SVG drawn in `line`, between the matches list and the Nights list. A Night's date sits in a 44 px circle like a ball, with the number in Big Shoulders.
5. **Team colours appear only on the jersey** and in a 4 px colour bar beside a team's name in lists, so pages don't turn into a rainbow.

**Motion**
- Durations 120–240 ms. Easing `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- Allowed: button press (scale 0.98, 120 ms); jersey colour change (fill transition 240 ms); jersey "settle" when the team changes (scale 0.97 → 1, 180 ms); bottom sheet slide (200 ms); success "stamp" on the jersey (rotate −4° → 0, scale 1.06 → 1, 220 ms, once).
- Nothing animates on scroll. Under `prefers-reduced-motion: reduce`, keep colour changes and remove every transform.

### 3.3 The memorable moment: the live jersey

The back of a football shirt that updates as the guest types: their team's colours, their name across the shoulders and their number in the middle.

- **Where.** At the top of `/join`, sticky. It is 260 px tall at first and shrinks to 150 px when any input below has focus (the keyboard takes half the screen). The stage is `pitch-deep`, with the centre-circle line behind the shirt.
- **Drawing.** Inline SVG, `viewBox="0 0 320 360"`: one path for the shirt back with sleeves and collar, clipped (`<clipPath>`) to fill with one of 5 patterns from the team record:
  - `solid`
  - `stripes`: 7 vertical bands
  - `hoops`: 6 horizontal bands
  - `halves`: left and right
  - `sash`: diagonal band
- **Name.** Placed along an arc above the number (`<textPath>` on a circle of radius 260), uppercase Graduate, fill `team.textColor`, with a 1.5 px stroke in `team.secondary` (`paint-order: stroke`) so it reads on striped shirts. Above 9 characters, set `textLength` to the arc's usable width and `lengthAdjust="spacingAndGlyphs"`.
- **Number.** Graduate at 120, centred at y = 230, same fill and stroke rule.
- **Placeholders.** Until the guest types, show `YOUR NAME` at 40% opacity and the number **12**, a nod to "12–12". The name is pre-filled from the first name once that field is filled, if the shirt name is still empty.
- **No team or "Other".** Show the **Crobar house shirt**: `#0B2A1E` body, a gold `#D9A441` collar and gold lettering.
- **Limits.**
  - Name: 1–12 characters; A–Z, space, `-`, `'` and `.`; converted to uppercase as typed.
  - Number: whole number 0–99.
  - Names on a blocklist (`lib/jersey/blocklist.ts`: English profanity plus common Nigerian Pidgin and Yoruba insults, maintained by staff) get a gentle message.
  - Every name also needs staff approval before anything is printed (section 8).
- **Accessibility.** `role="img"` with an `aria-label` such as "Preview: red and white shirt with ADE and number 9 on the back". The label updates on blur, not on every keystroke.
- **Team colours.** Store hex values per team in the database, editable in admin. The seed values below are approximations of club colours (Unconfirmed). Colours alone are fine; never draw crests or kit-maker marks.

| Team | primary | secondary | text | pattern |
|---|---|---|---|---|
| Arsenal | `#DB0007` | `#FFFFFF` | `#FFFFFF` | solid |
| Chelsea | `#034694` | `#FFFFFF` | `#FFFFFF` | solid |
| Manchester United | `#DA291C` | `#000000` | `#FFFFFF` | solid |
| Manchester City | `#6CABDD` | `#1C2C5B` | `#1C2C5B` | solid |
| Liverpool | `#C8102E` | `#F6EB61` | `#FFFFFF` | solid |
| Tottenham | `#FFFFFF` | `#132257` | `#132257` | solid |
| Newcastle | `#000000` | `#FFFFFF` | `#FFFFFF` (on a `#000` number panel) | stripes |
| Barcelona | `#A50044` | `#004D98` | `#F4D35E` | stripes |
| Real Madrid | `#FFFFFF` | `#FEBE10` | `#1D1D5B` | solid |
| Bayern | `#DC052D` | `#FFFFFF` | `#FFFFFF` | solid |
| Dortmund | `#FDE100` | `#000000` | `#000000` | solid |
| PSG | `#004170` | `#DA291C` | `#FFFFFF` | sash |
| Juventus | `#FFFFFF` | `#000000` | `#000000` (on a white number panel) | stripes |
| Inter | `#0068A8` | `#000000` | `#FFFFFF` | stripes |
| AC Milan | `#FB090B` | `#000000` | `#FFFFFF` | stripes |
| Nigeria (Super Eagles) | `#008751` | `#FFFFFF` | `#FFFFFF` | solid |
| Other / just here for football | `#0B2A1E` | `#D9A441` | `#D9A441` | solid |

Striped shirts need a solid number panel (a rounded rectangle in `primary` or white behind the name and number), as real kits do. Add `numberPanel: boolean` to the team record. Which teams to offer is Open question 6.

### 3.4 States, per screen pattern

| State | Treatment |
|---|---|
| Loading (checking a saved device) | Full-screen `pitch` with the logo and one line, "Checking you in…", plus a 3-dot loader in gold (opacity pulse; static under reduced motion). Never show the form and then swap it out. |
| Loading (submitting) | The button keeps its width, its label changes to "Signing you up…", and it is disabled with `aria-busy`. No spinner over the page. |
| Empty | One sentence in sage and one action. Never an illustration plus a paragraph. |
| Error (field) | A 2 px `flag` border on the input and the message below it in `flag` at 14 px. Focus moves to the first invalid field. |
| Error (server or network) | An inline panel at the top of the form: `turf` background, a 4 px `flag` left bar, a cream message, and a "Try again" button. Never a toast. |
| Success | The jersey "stamp" animation, the H1 in Big Shoulders and one primary next action. |
| Offline | `navigator.onLine === false` on submit → "You're offline. Get on the Crobar Wi-Fi or mobile data and tap Join again." Keep everything the guest typed. |

---

## 4. Screens and copy

Voice: a friendly bartender who knows football. Short sentences, warm and direct, a little playful. No fine-dining words ("curated", "exquisite", "elevated", "experience"). Light Lagos flavour is fine ("Oya") but stay readable for everyone. Times use 12-hour format with lowercase am/pm, for example "6:30pm", always in Lagos time.

### 4.1 Links page, QR version: `/?from=qr`
**Purpose:** the single entrance. Sign up new guests; check in returning devices automatically.
**Layout, top to bottom:**
1. Logo (120 px) on the pitch-marking hero.
2. Scoreboard strip with the next screened match. Hidden when there's none.
3. The main block, which depends on the device (below).
4. Link rows: menu, Wi-Fi, What's on, review.
5. Social icons (hidden until handles are set; Unconfirmed).
6. Privacy.

**New device, main block:**
- H1 (Hero): **"Match day? You're in the right place."**
- Body: "Join the Crobar squad. Pick your team, put your name on a shirt, and we'll tell you every time your team plays."
- Draw line (only when the draw is on): "Every new member gets a shot at a custom jersey."
- Primary button: **"Join the squad"** → `/join?from=qr`
- Small text: "Takes about a minute. Free Wi-Fi when you're done."

**Returning device (valid token):** the page POSTs the check-in on load (once per Lagos day; more in section 5).
- Checking: "Checking you in…"
- Success, H1: **"Welcome back, Ade."**
- Body: "Visit 4 logged. Enjoy the game." (Use "Visit logged" on the first visit of the day and "You're already checked in today" on repeat scans.)
- If their team plays today: "Arsenal v Chelsea kicks off at 6:30pm." in a scoreboard strip.
- Small link: "Not you? Join with your details" (clears the token).

**Link rows** (each row: 1 px `line` dividers, no boxes; icon 24 px in gold, label 17 px Jost 500, chevron in sage):
- "See the menu" → `/menu/` (a plain `<a>`, never a route)
- "Free Wi-Fi": members get the bottom sheet with the details; others get "Join the squad to get the Wi-Fi password."
- "What's on this week" → `/whats-on`
- "Tell us how we did" → `/review`
- "Bringing a group? Message us" → WhatsApp (hidden until the number is set; Unconfirmed)

### 4.2 Links page, normal version: `/`
Same as the QR version, with these differences:
- No automatic check-in, ever.
- H1: **"Never miss your team at Crobar."**
- Body: "Get an email on match days with the kick-off time in Lagos."
- Button: **"Get match-day alerts"** → `/join` (joining from home: no visit is recorded)
- Under the rows: "At Crobar? Scan the QR code at the entrance to check in."

### 4.3 Join: `/join` (and `/join?from=qr`)
**Purpose:** one scrolling form with the live jersey sticky on top.
**Order** (fun first, details second; it converts better at a door):
1. **Your team.**
   - H2: "Who do you support?"
   - A 3-column grid of team swatches: each is a mini shirt silhouette in team colours with the short name below. A "More teams" search field sits below it.
   - Last swatch: "Other / just love football".
   - Selecting one updates the jersey.
2. **Your shirt.**
   - H2: "Put your name on it."
   - Field "Name on the shirt": placeholder "ADE"; help "Up to 12 letters."
   - Field "Number": numeric keypad, placeholder "12"; help "0 to 99."
3. **Your details.**
   - H2: "Where do we send match days?"
   - Fields: First name; Last name; Phone (country picker, Nigeria first, as in Indigo's `components/PhoneInput.tsx`); Email.
   - Email help: "We'll only email you about Crobar."
4. **The small print** (all boxes unticked by default):
   - Required: "I'm 18 or older."
   - Required: "I agree to the [Privacy Policy] {+ when the draw is on: and the [Jersey Draw Rules]}."
   - Optional (separate): "Email me on match days and about nights at Crobar. Unsubscribe any time." (This is the marketing opt-in; see sections 9 and 11, and Open question 3.)
5. Primary button: **"Join the squad"** (when the draw is on: "Join and enter the draw").

**Error copy:**
- First name: "What should we call you?"
- Last name: "Add your last name, please."
- Phone: "That number doesn't look right. Try 0803 123 4567."
- Email: "Check your email address, e.g. name@example.com."
- Age: "You need to be 18 or older to join."
- Privacy: "Please accept the privacy policy to continue."
- Shirt name blocked: "Let's keep it friendly. Try another name."
- Shirt number: "Pick a number from 0 to 99."
- Already a member (same email): sign them in instead; see the success copy below.
- Rate limited: "Lots of people joining from this network. Give it a minute and try again."
- Server: "Something went wrong on our side. Tap Join again."

### 4.4 Join success (same route, success state)
- Jersey "stamp" animation.
- H1: **"You're in, Ade."**
- Body: "Welcome to the Crobar squad. Check your inbox: we've sent your welcome email to ade@example.com."
- If the welcome email failed: "Your welcome email is running late. You're signed up all the same."
- Draw block (draw on only): "You're in the draw for a custom jersey. Winner announced {Draw.endsAt, e.g. Sunday 31 January}." Link: "Draw rules".
- Next match block (scoreboard strip): "Next up: Arsenal v Chelsea · Sat 4 Jan · 6:30pm". Below: "We'll email you that morning."
  - No fixture known: "We'll email you as soon as their next match is on the calendar."
  - Not opted in to match-day emails: replace with "Want a heads-up on match days? [Turn on match-day emails]" (signed link to preferences).
- Wi-Fi block (`turf` panel, 4 px radius): "Crobar Wi-Fi", the network name, the password, and a "Copy password" button (copied state: "Copied"). If the env vars are missing: "Ask any of our staff for the Wi-Fi password."
- Button: **"See what's on"** → `/whats-on`
- Small link: "Signing up a friend? Start a new sign-up" (clears this browser's token).

**Existing member submits again** (same email): treat it as a sign-in on this device. Don't create a duplicate member and don't add a second draw entry.
- H1: "Good to see you again, Ade."
- Body: "You're already in the squad. We've updated your shirt."
- Only update the shirt or team when the token or email matches. Never change contact details silently; offer "Update your details" through a signed link sent by email.

### 4.5 What's on: `/whats-on`
**Purpose:** fixtures being shown plus quiet-day Nights, for the next 14 days.
- H1: **"What's on at Crobar"**
- A "My team" toggle (members, recognised device): only their team's fixtures.
- Fixture rows grouped by Lagos day ("Today", "Tomorrow", "Sat 4 Jan"). Each row:
  - 4 px colour bars for both teams
  - `ARS v CHE` in Big Shoulders 800
  - the time in gold
  - the competition in sage
  - the tag "On the big screen" when staff mark it as showing
- Snooker-rack divider, then **"Nights at Crobar"**: ball-date circle, title (Big Shoulders 28), one-line description, and an optional square photo.
- Empty (fixtures): "No big games on the calendar this week. The snooker table's free, though."
- Empty (Nights): "Nothing special on yet. Check back soon."
- Error: "We couldn't load the fixtures. Pull down to refresh."

### 4.6 Review: `/review` (noindex)
- H1: **"How was your visit?"**
- Overall rating (required, 5 stars, 48 px targets).
- Optional ratings: Food & drinks · Screens & sound · Service · Vibe.
- "Anything we should know?" (≤ 1000 characters).
- "Want a reply? Phone or email (optional)".
- Honeypot field `website`, hidden.
- Button: "Send feedback".
- Success: "Thanks, that really helps. Our team reads every one." If `googleReview` is set: "Got a minute more? [Review us on Google]". Show it to everyone, whatever their rating.

### 4.7 Preferences and unsubscribe: `/unsubscribe?t=<signed token>` (noindex)
- H1: **"Your Crobar emails"**
- Shows the member's email (masked: `a***@gmail.com`).
- Toggles: "Match-day emails for [team]", "Nights and offers".
- "Change team" picker.
- Buttons: "Save" and the secondary "Unsubscribe from everything".
- Success: "Saved. You'll only hear from us about what you picked." Or: "You're unsubscribed. You'll still get emails about a prize you've won."
- Danger area: "Delete my details". It opens a confirm sheet: "This removes your name, contact details, shirt and visits. You'll leave the draw. This can't be undone." Button: "Delete my details" (POST).
- Invalid token: "This link doesn't work any more. Email us and we'll sort it out." (Crobar contact Unconfirmed.)

### 4.8 Draw rules: `/draw-rules` (404 while the draw is off)
Plain text from the owner's lawyer-approved rules (section 11). H1: "Jersey Draw Rules".

### 4.9 Privacy: `/privacy`
Real, reviewed text (Indigo's is a placeholder). H1: "Privacy Policy". "Back" goes to the referring page, or `/` (Indigo hardcodes `/welcome`, `app/privacy/page.tsx`).

### 4.10 404 and error
- 404 H1: **"Offside."** Body: "That page doesn't exist." Button: "Back to Crobar".
- 500 H1: **"Half-time."** Body: "Something broke on our side. Try again in a minute."

---

## 5. User flows

**First scan (new guest at the venue)**
1. QR → `/?from=qr`. No token in localStorage (`crobar_device`) → the new-device block.
2. "Join the squad" → `/join?from=qr` → the guest fills in the form. `POST /api/join` with `{ from: "qr", teamSlug, shirtName, shirtNumber, firstName, lastName, phoneCountry, phone, email, age18: true, privacy: true, marketing: bool }`.
3. Server:
   - validate and rate-limit
   - normalise the phone to E.164
   - upsert the Member by email (race-safe, as Indigo's `upsertGuest`)
   - store the device token hash
   - record a Visit if `from=qr` **and** within opening hours (hours Unconfirmed)
   - create a DrawEntry if the draw is open and no entry exists for this member or this phone
   - send the welcome email (await with an 8 s timeout, never throw)
   - return `{ deviceToken, member summary, nextFixture, wifi, emailSent }`
4. The page saves the token and shows the success state.

**Returning scan (known device)**
1. QR → `/?from=qr`. A token exists → `POST /api/checkin { token }`.
2. Server:
   - hash the token and find the member (unknown → 401)
   - the visit is one per member per Lagos date (unique index); a repeat scan the same day returns `alreadyToday: true`
   - outside opening hours: no visit, but still greet them
3. Page: "Welcome back" + visit count + today's fixture for their team. A 401 clears the token and shows the new-device block.

**Joining from home**
`/` → "Get match-day alerts" → `/join` (no `from=qr`). Same form; **no Visit is recorded**. The welcome email says "See you at Crobar". On their first real QR scan the device is already known, so they're checked in.
- A member who joined from home on a laptop and later scans on their phone has no token on the phone. The form recognises their email ("Good to see you again"), adds this device (up to 3) and records the visit.

**Unsubscribing**
- Every email has a footer link to `/unsubscribe?t=…` (preferences) and a `List-Unsubscribe` header pointing to `POST /api/unsubscribe?t=…` (one-click, RFC 8058).
- There is no GET handler, so link scanners can't unsubscribe anyone (as in Indigo's `app/api/unsubscribe/route.ts`).
- One-click sets `emailOptOut: true`. The page can instead turn off a single stream or change team.

**Winning**
1. Staff (admin role) close the draw in Admin → Draw.
2. "Run the draw" picks a winner with `crypto.randomInt` over eligible entries (one per member and per phone). It stores who ran it, a witness name, the time and the entry count.
3. The winner gets a transactional email:
   - Subject: "You won the Crobar jersey draw"
   - How to claim it: bring ID matching the name; the jersey uses the name and number they chose, after staff approval.
   - Claim deadline: 14 days (Unconfirmed; set in the rules).
4. Staff mark it "Contacted", then "Claimed".
5. Unclaimed by the deadline → "Redraw" (the original result stays, with `redrawOf` linking the two).
6. Winners are never shown publicly unless the rules and the winner's consent allow it.

---

## 6. Data model (MongoDB + Mongoose)

One new database, separate from Indigo's (Indigo's project notes say Crobar gets its own codebase and database). All times are stored in UTC. A `lagosDate` string (`YYYY-MM-DD`) is stored where it's needed for uniqueness.

**Team** (Indigo: none)
| Field | Type | Notes |
|---|---|---|
| slug | string, unique | `arsenal` |
| name, shortName, code | string | "Arsenal", "Arsenal", "ARS" |
| colors | `{ primary, secondary, text: string(hex), pattern: "solid"\|"stripes"\|"hoops"\|"halves"\|"sash", numberPanel: boolean }` | Edited in admin |
| externalIds | `{ footballData?: number }` | Feed team id (see section 7) |
| aliases | string[] | For manual fixtures and dedupe ("Man Utd", "Manchester United FC") |
| active, sort | boolean, number | |

**Member** (Indigo: `models/Guest.ts` + `models/WalkIn.ts` + `models/WifiSignup.ts`)
| Field | Type | Notes |
|---|---|---|
| firstName, lastName | string ≤ 60 | `requiredText` |
| email | string, unique, lowercase | |
| phone | string E.164, indexed | Indigo: `Guest.phone` |
| phoneCountry | string(2) | |
| teamId | ObjectId → Team | |
| shirt | `{ name: string ≤ 12, number: 0–99, status: "pending"\|"approved"\|"rejected", reviewedBy?, reviewedAt? }` | |
| consent | `{ privacyAt: Date, privacyVersion: string, age18At: Date, marketingAt?: Date, marketingVersion?: string }` | Indigo: `WalkIn.consentAt`, `privacyVersion` |
| prefs | `{ matchday: boolean, nights: boolean }` | Both default to whether the marketing box was ticked |
| emailOptOut, unsubscribedAt | boolean, Date | Indigo: same names on Guest |
| deviceTokens | `[{ hash: string, addedAt: Date, lastSeenAt: Date }]`, max 3, multikey index (unique) | Indigo: `Guest.deviceToken` (one) |
| source | `"qr"\|"home"` | |
| visitCount, firstVisitAt, lastVisitAt | number, Date, Date | Indigo: `visitCount`, `firstWalkInAt`, `lastWalkInAt` |
| welcomeEmail | `"sent"\|"failed"\|"pending"` | |
| timestamps | | |

**Visit** (Indigo: `WalkIn`, one doc per visit)
| Field | Type | Notes |
|---|---|---|
| memberId | ObjectId | |
| at | Date | |
| lagosDate | string | **Unique index `{ memberId, lagosDate }`**: one visit per day |
| method | `"join"\|"token"\|"staff"` | |
| fixtureIds | ObjectId[] | Fixtures being screened at that time (for match-day pull) |

**Fixture** (Indigo: none; the closest is `venueConfig.events`)
| Field | Type | Notes |
|---|---|---|
| source | `"feed"\|"manual"` | |
| externalId | string, unique sparse | `fd:123456` |
| competition | `{ code?: string, name: string }` | |
| homeTeamId, awayTeamId | ObjectId? | null when the team isn't in our list |
| homeName, awayName | string | Always set |
| kickoffAt | Date (UTC) | |
| lagosDate | string | Derived from kickoffAt |
| status | `"scheduled"\|"postponed"\|"cancelled"\|"suspended"\|"finished"` | |
| showing | boolean | Staff mark "On the big screen" |
| suppressed | boolean | A feed fixture hidden because a manual one replaces it |
| kickoffHistory | `[{ from: Date, to: Date, at: Date }]` | For change emails |
| lastSyncedAt | Date | |

**EmailSend** (Indigo: the `Booking.reminderSent` boolean and the `email-errors.log` file)
| Field | Type | Notes |
|---|---|---|
| memberId | ObjectId | |
| kind | `"welcome"\|"matchday"\|"change"\|"nights"\|"winner"` | |
| dedupeKey | string, **unique** | e.g. `matchday:<memberId>:<lagosDate>` |
| fixtureIds | ObjectId[] | |
| status | `"claimed"\|"sent"\|"failed"\|"skipped"` | |
| providerId, error | string | Never log the email body or API keys |
| attempts, claimedAt, sentAt | number, Date, Date | |

**Night** (Indigo: `/events/events.json`)
`title`, `description` (≤ 200), `date` (YYYY-MM-DD) **or** `weekday` (0–6, recurring), `startTime` (`HH:mm`), `image?`, `active`, `quietDayOnly: boolean`.

**Draw, DrawEntry, DrawResult** (Indigo: the `rewardsClaimed[]` array on Guest)
- `Draw`: name, opensAt, endsAt, status (`draft|open|closed|drawn`), rulesVersion, permitRef?, winnersCount.
- `DrawEntry`: drawId, memberId, phone. **Unique `{drawId, memberId}` and `{drawId, phone}`**: one entry per person, enforced by the database. Indigo's phone check is not race-safe; see section 12.
- `DrawResult`: drawId, entryId, memberId, drawnAt, drawnBy, witness, entriesCount, status (`drawn|contacted|claimed|expired`), redrawOf?.

**Review**: as in Indigo's `models/Review.ts`, with `food` → `foodDrinks` and `atmosphere` → `vibe`, plus `screens`.

**StaffUser**: as in Indigo (`email`, `passwordHash`, `role: "admin"|"host"`, `lastLoginAt`), but roles are enforced.

**RateLimit**: copied from Indigo (`key` unique, `count`, `expiresAt` with a TTL index).

**Settings** (singleton): `drawEnabled: boolean` (default **false**), `updatedBy`, `updatedAt`.

**Erasure**: `emailHash` (sha256), `phoneHash`, `at`, `by`. This proves a deletion happened and stops staff re-importing that person.

---

## 7. Match-day engine

**Where fixtures come from**
- **Recommended: football-data.org v4.**
  - The free tier covers 12 competitions at 10 requests per minute. Per third-party summaries, these are the Premier League, Championship, Bundesliga, Serie A, La Liga, Ligue 1, Eredivisie, Primeira Liga, Champions League, Brasileirão, the Euros and the World Cup. **Unconfirmed:** check the list on the official pricing page.
  - It gives kick-off times in UTC and statuses such as `SCHEDULED`, `TIMED`, `POSTPONED`, `SUSPENDED`, `CANCELLED` and `FINISHED`.
  - The Europa League, the FA Cup and other domestic cups, AFCON and Super Eagles qualifiers are most likely **not** in the free tier (Unconfirmed). These are added by hand.
  - Check its terms on commercial use before launch (Open question 8). API key in `FOOTBALL_DATA_TOKEN`.
- **Alternative:** a paid feed (API-Football or similar) if the owner wants the cups and the Super Eagles automatically. The code keeps the feed behind one adapter (`lib/fixtures/feed.ts`, function `fetchFixtures(fromDate, toDate): FeedFixture[]`), so swapping feeds touches one file.

**Sync job: `GET /api/cron/fixtures`** (every 3 hours)
1. Fetch matches for the next 14 days for the competitions in `venueConfig.competitions`. Use one request per competition, spaced ≥ 7 s apart to stay under 10 per minute.
2. Upsert by `externalId`. Map home and away team ids through `Team.externalIds.footballData`. Unknown teams keep `homeName` / `awayName` and a null `teamId`.
3. If `kickoffAt` changed: push to `kickoffHistory` and update `lagosDate`. If the status changed to postponed, cancelled or suspended: update it. If an email already went out, the change job handles it (below).
4. A feed fixture with the same two teams within ±36 h of an active manual fixture is marked `suppressed: true` (the manual one wins).
5. Return `{ fetched, created, updated, changed, errors }` as JSON so the cron log shows it.
- **Team mapping setup:** a seed script (`npm run seed:teams`) inserts the team list from section 3.3. An admin page, "Match teams to feed", lists feed team names with a dropdown to link each to a Team, so ids are never hand-typed.

**Send-time rule (Africa/Lagos, UTC+1 all year, no daylight saving)**
```ts
// lib/fixtures/sendTime.ts — pure, unit-tested
// Kick-off from 12:00 Lagos → email at 09:00 that Lagos day.
// Kick-off before 12:00 Lagos (rare: Asia, late Americas) → email at 18:00 the previous Lagos day.
export function matchdaySendAt(kickoffAt: Date): Date {
  const LAGOS = 60 * 60 * 1000;
  const local = new Date(kickoffAt.getTime() + LAGOS);           // UTC fields = Lagos wall clock
  const day = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const sendLocal = local.getUTCHours() >= 12 ? day + 9 * 3600e3 : day - 6 * 3600e3; // 09:00 or prev 18:00
  return new Date(sendLocal - LAGOS);
}
```
Display every time with `Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", … })`. Never rely on the server's time zone; cPanel servers often run on UTC or US time.

**Sender: `GET /api/cron/matchday`** (every 15 minutes)
1. Find fixtures where `status = "scheduled"`, not suppressed, `matchdaySendAt(kickoffAt) <= now`, `kickoffAt > now`, and at least one side has a `teamId`.
2. For each Lagos date, group fixtures by member: members whose `teamId` is home or away, with `prefs.matchday`, `consent.marketingAt` set and `emailOptOut` false.
3. **No duplicates:** for each member, insert `EmailSend { dedupeKey: "matchday:<memberId>:<lagosDate>", status: "claimed" }`.
   - A duplicate-key error means the email was already claimed: skip it.
   - This is Indigo's claim-before-send pattern (`app/api/cron/reminders/route.ts`), backed by a unique index instead of a boolean.
   - A member whose team plays twice in one Lagos day (very rare) gets one email listing both.
4. Send in batches (Resend supports batch sends; the size and rate limits are **Unconfirmed**, so check the docs and throttle to stay well inside them).
   - Mark each `sent` with `providerId`, or `failed`.
   - **On failure, delete the claim** so the next run retries, but only while `kickoffAt` is more than 60 minutes away.
5. Respect a per-run cap (`MATCHDAY_BATCH_LIMIT`, default 500 emails per run) so one run never overruns cPanel's request timeout. The next 15-minute run continues.
6. Return `{ fixtures, eligible, claimed, sent, failed, skipped }`.

**Postponed and moved matches: `GET /api/cron/matchday` also runs this check**
- Before sending, re-read the fixture. If it's no longer `scheduled`, or the kick-off moved to another Lagos date, don't send.
- After a send, if the fixture becomes postponed or cancelled, or the kick-off moves by ≥ 30 minutes: send **one** "change" email per member per fixture (`dedupeKey: "change:<memberId>:<fixtureId>"`), but only if a match-day email went out and the original kick-off is still in the future.
  - Subject: "Change of plan: Arsenal v Chelsea" or "Arsenal v Chelsea now kicks off at 8pm".
- A move to a new date resets nothing: the new date gets its own match-day email through the normal rule.

**Adding a match by hand** (Admin → Matches → "Add a match"; for the Super Eagles, the cups and anything the feed misses)
- Fields:
  - Home: a team from the list, or free text
  - Away: a team from the list, or free text
  - Competition (free text with suggestions: AFCON, World Cup Qualifier, FA Cup, Europa League, Friendly)
  - Date and time in **Lagos time** (labelled "Lagos time")
  - "On the big screen" toggle
- Validation: the kick-off must be in the future. A warning (not a block) shows when a fixture with the same teams already exists within ±36 h.
- A manual fixture suppresses a matching feed fixture (step 4 of the sync). Staff can edit or cancel it; cancelling after the email went out triggers the change email.
- **Nigeria fans:** the "Nigeria (Super Eagles)" team exists in the list, so a manual "Nigeria v Ghana" fixture emails every member who picked Nigeria.

**Weekly Nights email: `GET /api/cron/nights`** (Mondays 10:00 Lagos)
- Sent to members with `prefs.nights` and marketing consent: "This week at Crobar", listing this week's active Nights. Prefer Nights on days with no fixture for that member's team.
- `dedupeKey: "nights:<memberId>:<ISO week>"`.
- Skip the send entirely if there are no Nights this week.

**Frequency cap:** at most 4 marketing emails per member in any 7 days, counted from `EmailSend`. Match-day emails take priority over Nights.

**Testing the engine:** pure functions (`matchdaySendAt`, `eligibleMembers`, `shouldSendChange`) take `now` as a parameter. Add unit tests with Vitest (`npm test`) for:
- a 21:00 Lagos kick-off
- a 01:00 Lagos kick-off (the email goes out the previous evening)
- a 30-minute kick-off change
- a match postponed after the email was sent
- a team playing twice on one day
- a dedupe-key collision

Indigo has no tests; this engine is where they pay off.

---

## 8. Admin (`/admin`)

Login, session and rate limits are copied from Indigo (`lib/auth.ts`: HS256 JWT in an httpOnly cookie, 7 days; bcrypt; 20 attempts per 15 min per IP and 10 per email). There is a seed script, `npm run seed:admin` (and `-- --reset`), reading `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` from `.env.local`.

**Roles (enforce them in every route through `requireStaff(role)`):**
- `host`: Members (read-only, contact details masked except phone), Visits, Matches (toggle "showing", add manual), Nights, Reviews, approve shirt names.
- `admin`: everything, including exports, the draw, Settings, deleting members and staff management.

**Layout:** a left sidebar on desktop and a top bar with a sheet menu on mobile, as in Indigo's `components/admin/AdminDashboard.tsx`.
- Restyled for Crobar: `pitch` sidebar, white content area, and gold `#D9A441` only on the active nav item and primary buttons (`pitch` text on gold).
- Jost throughout; phone and email in bold for legibility (Indigo's `admin.phone|email`).
- Keep the tabs mounted when switching, so filters persist (as Indigo does).

**Tabs**
1. **Members**
   - Search by name, email or phone.
   - Filter by team (a chip row with counts, e.g. "Arsenal 212"), source (QR or home), marketing on or off, shirt status.
   - Columns: name, team (colour bar), phone, email, visits, last visit, joined, emails on/off.
   - Row actions: view, resend welcome email, delete (admin).
   - **Members by team** summary bar at the top: a horizontal bar chart of the top 10 teams.
2. **Visits**
   - Date range chips (Today, Yesterday, 7 days, 30 days, All; computed in Lagos time, as Indigo's `lib/dateRange.ts`).
   - A count by weekday split into **match days vs quiet days** (the business goal).
   - A list with "3rd visit" labels, as Indigo's Walk-ins tab.
   - Manual "Log a visit" (staff method) for guests without phones.
3. **Matches**
   - Upcoming 14 days, grouped by Lagos day.
   - Each row: teams, kick-off (Lagos), competition, source tag (Feed or Manual), "On the big screen" toggle, **"Members to email: 143"**, and email status ("Scheduled 09:00", "Sent 141 / failed 2", "Cancelled").
   - Buttons: "Add a match", "Sync now" (admin; calls the sync once), "Match teams to feed".
4. **Emails**
   - A log from `EmailSend`: filters by kind, status and date; counts sent / failed / skipped per day.
   - "Retry failed" (admin) for failures under 24 h old where the fixture hasn't kicked off.
   - Shows the last cron run per job (store `{ job, at, result }` in a `CronRun` collection), so silent cron failures are visible (see lesson 2).
5. **Draw** (visible even when the draw is off, with a banner: "The draw is hidden from guests until you switch it on in Settings")
   - Current draw: entries count, opens / ends dates.
   - **Shirt names to approve** (approve / reject with a reason).
   - "Close entries", "Run the draw" (a confirm dialog asking for a witness name).
   - Results with contact and claim status, "Redraw".
6. **Nights**: create and edit quiet-day Nights (title, one-off date or weekly day, time, description, photo upload into `public/uploads` (Unconfirmed: use a `public_html` folder like `/events/` if uploads don't survive redeploys), active).
7. **Reviews**: copied from Indigo's `components/admin/ReviewsPanel.tsx` (newest first, average, star filter, read / unread, CSV).
8. **Settings** (admin): the draw switch, Wi-Fi status (shows "set" or "missing" for the env vars, never the values), staff users (add, reset password, role).

**Exports (admin only)**
- Members `.xlsx` via exceljs: phone and shirt number stored as text (`numFmt "@"`), as in Indigo's `app/api/admin/export/route.ts`.
- Columns: First name, Last name, Email, Phone, Team, Shirt name, Shirt number, Source, Joined (Lagos), Visits, Last visit, Match-day emails, Nights emails, Unsubscribed, Privacy version, Marketing consent at.
- Visits CSV and Reviews CSV use formula-safe cells (`csvCell` from Indigo's `lib/csv.ts`, reproduced below).
- Every export writes an audit line (`ExportLog { by, kind, rows, at }`).

```ts
// formula-safe CSV cell (from Indigo lib/csv.ts)
export function csvCell(value: unknown): string {
  let s = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s) && !/^\+\d+$/.test(s)) s = "'" + s;   // neutralise formulas, keep +234…
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
```

---

## 9. Email

**Provider: Resend** (the `resend` npm package), as Indigo uses.
- Indigo sends from `EMAIL_FROM` on a sending subdomain that has no mailbox. Replies go to a separate Zoho inbox via `replyTo` (`lib/email.ts`).
- For Crobar: verify a **new sending domain for crobarlagos.com** in Resend (a subdomain such as `send.crobarlagos.com`, with SPF and DKIM records from Resend, and a DMARC record on the root domain). Set `EMAIL_FROM` (e.g. "Crobar <hello@send.crobarlagos.com>") and `EMAIL_REPLY_TO` from the environment. Replies may land in a Zoho mailbox, but **never send from a Zoho Mail mailbox** (SMTP). Zoho Mail is built for person-to-person mail, not bulk or automated sending.
- **Does Resend allow automated marketing email?** Yes, to people who opted in. Resend's acceptable-use policy and consent guide require:
  - real opt-in consent (a separate, **unticked** checkbox; a line in the terms or a pre-ticked box doesn't count)
  - an unsubscribe option
  - compliance with local law
  - Resend can pause accounts with high bounce or complaint rates.
  So the separate marketing checkbox in section 4.3 is required, not just nice to have. Sources: resend.com/legal/acceptable-use and resend.com/docs/knowledge-base/what-counts-as-email-consent. Check both again before launch; the AUP page I saw was dated 9 December 2026.
- Volume: a big fixture could mean several hundred sends in one run. Resend's plan limits (daily and monthly quota, requests per second) are **Unconfirmed**; check them and choose the plan before launch (Open question 7).

**`sendEmail()`: reuse Indigo's wrapper with these changes**
```ts
// lib/email/send.ts — every email goes through here
type Kind = "transactional" | "marketing";
export async function sendEmail(o: { to: string; subject: string; html: string; text: string; kind: Kind;
  memberId: string; dedupeKey: string }): Promise<"sent" | "skipped" | "failed"> {
  // 1. marketing: skip unless member.consent.marketingAt && !member.emailOptOut (and the right prefs flag)
  // 2. RESEND_API_KEY + EMAIL_FROM from env; missing → "failed" + logged (never throw)
  // 3. headers: List-Unsubscribe <one-click URL>, List-Unsubscribe-Post: List-Unsubscribe=One-Click
  // 4. 8 s timeout race (as Indigo), result written to EmailSend (status, providerId, error) — not a file
}
```
- **Remove** Indigo's hardcoded `bcc` to a team address on every email (`lib/email.ts:130`). It copies every guest's email to staff and doubles bulk volume.
- **Remove** the hardcoded `replyTo` and the fallback production URL in `appUrl()` (`lib/unsubscribe.ts`, which falls back to Indigo's domain). In production, a missing `APP_URL` must be an error.
- Always send a plain-text part as well as the HTML.

**Templates** (inline styles and table layout, as in Indigo's `emailLayout`, because email clients strip `<style>`)
- Design: a 600 px column on `#0B2A1E`, with the logo PNG at the top (absolute URL `APP_URL/brand/crobar-logo.png`, 120 px tall).
- Headings in Big Shoulders Display with the fallback `Impact, 'Arial Narrow', sans-serif` (web fonts load in Apple Mail only).
- Body in `'Century Gothic', 'Trebuchet MS', sans-serif`, cream `#F4EBD6` on `#0B2A1E`.
- Buttons: gold `#D9A441` with `#0B2A1E` text.
- `<meta name="color-scheme" content="dark light">`.
- The shirt appears as a table block, not an image (Gmail blocks SVG): a cell filled with the team's primary colour, the name in 22 px and the number in 56 px, both bold, in `team.text`.

| Template | Kind | Subject | Content |
|---|---|---|---|
| Welcome | transactional | "Welcome to the Crobar squad, Ade" | Shirt block; "You're in." Next fixture for their team (if known) in Lagos time. Draw line when on. "What's on" button. If they didn't opt in to marketing: "Want match-day emails? Turn them on" (signed preferences link). |
| Match day | marketing | "Arsenal v Chelsea today · 6:30pm kick-off" | Scoreboard block: teams, time, competition. "On the big screen at Crobar" (only if `showing`; otherwise "Watch it with us at Crobar" if it falls in opening hours, Unconfirmed). "Bringing friends? Message us" (WhatsApp, if set). One quiet-day teaser line: the next Night. Preheader: "Kick-off 6:30pm Lagos time." |
| Change | marketing | "Change of plan: Arsenal v Chelsea" | New time, or "postponed", or "cancelled"; "We'll email you when there's a new date." |
| Nights weekly | marketing | "This week at Crobar" | Up to 3 Nights with date circles; "See what's on" button. |
| Draw winner | transactional | "You won the Crobar jersey draw" | How to claim, deadline, ID needed, contact. |
| Delete confirmation | transactional | "Your details have been deleted" | Sent before the record is removed; no tracking. |

**Footer (every email)**
- Crobar's name and postal address (**required before marketing sends; Unconfirmed**).
- "You're getting this because you joined the Crobar squad."
- Links: "Change team or emails" (preferences) and "Unsubscribe".
- Unsubscribe tokens: copy Indigo's HMAC scheme.
```ts
// lib/unsubscribe.ts (from Indigo): token = base64url(email) + "." + HMAC-SHA256("unsubscribe:"+email) first 32 chars
// verify with crypto.timingSafeEqual; key = UNSUBSCRIBE_SECRET || SESSION_SECRET (required in production)
```

---

## 10. Tech plan

**Stack (same as Indigo, so the cPanel setup is already proven)**
- Next.js 14 App Router, TypeScript, `output: "standalone"`, `images.unoptimized: true` (cPanel can't run sharp).
- MongoDB Atlas + Mongoose (a new cluster or database for Crobar).
- Tailwind CSS 3 with the tokens from section 3.
- Resend, zod, libphonenumber-js, jose, bcryptjs, exceljs, dotenv (seed scripts only), Vitest (engine tests).
- **Simplify:** no `ics`, no `date-fns` (use `Intl` plus the small Lagos helpers), no booking or availability code, no `venue` enum, no gallery.

**Folder structure**
```
app/
  page.tsx                      links page (QR + normal)
  join/page.tsx                 join flow + success
  whats-on/page.tsx
  review/page.tsx
  unsubscribe/page.tsx          preferences
  privacy/page.tsx
  draw-rules/page.tsx           notFound() when draw off
  not-found.tsx  error.tsx
  admin/(login|page).tsx  admin/layout.tsx (noindex)
  api/
    join/route.ts  checkin/route.ts  wifi/route.ts (token → details)
    fixtures/route.ts (public read, next 14 days)
    reviews/route.ts  unsubscribe/route.ts  preferences/route.ts  delete-me/route.ts
    admin/{members,visits,matches,emails,draw,nights,reviews,settings,export,staff}/…
    cron/{fixtures,matchday,nights}/route.ts
  robots.ts  sitemap.ts  layout.tsx  icon.png  apple-icon.png
components/
  jersey/Jersey.tsx  jersey/TeamPicker.tsx
  links/ScoreboardStrip.tsx  links/LinkRow.tsx  links/Sheet.tsx (port Indigo's: portal, focus trap, inert)
  PhoneInput.tsx (port)  admin/…
lib/
  db.ts (port)  auth.ts (port + requireStaff)  rateLimit.ts (port)  validators.ts (port text/requiredText)
  phone.ts (port)  tokens.ts (port)  csv.ts (port)  privacy.ts  lagos.ts (date helpers)
  email/send.ts  email/templates.ts  unsubscribe.ts (port)
  fixtures/feed.ts  fixtures/sync.ts  fixtures/sendTime.ts  fixtures/matchday.ts
  jersey/blocklist.ts  draw.ts  venue.config.ts  ui.ts  adminUi.ts
models/  Member Team Visit Fixture EmailSend Night Draw DrawEntry DrawResult Review StaffUser RateLimit Settings Erasure CronRun ExportLog
scripts/ seed-admin.ts  seed-teams.ts
public/brand/crobar-logo.png  (copy of /menu/crobar-logo.png)
tests/   sendTime.test.ts  matchday.test.ts
```
Tailwind's `content` must include `lib/ui.ts` and `lib/adminUi.ts` if class strings live there. Indigo's buttons collapsed into circles when a class existed only in a `lib/` file that Tailwind didn't scan (`tailwind.config.ts` comment).

**Environment variable names** (values are never committed; `.env.local` locally, the cPanel Node.js app settings in production)
`MONGODB_URI`, `SESSION_SECRET`, `UNSUBSCRIBE_SECRET` (optional), `APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `CRON_SECRET`, `FOOTBALL_DATA_TOKEN`, `WIFI_NAME`, `WIFI_PASSWORD`, `MATCHDAY_BATCH_LIMIT` (optional), `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` (seed script only).

**`next.config.mjs`**
- Port Indigo's security headers, with a CSP of `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'`.
- Drop `'unsafe-eval'` and test in production mode.
- Add `Cache-Control` for `/brand/*`.
- Fonts come from `next/font`, which satisfies `font-src 'self'`. Indigo shipped a Google Fonts `<link>` that this CSP blocked, and every page fell back to Times/Arial until commit 4c7bc10.

**Keeping `/menu` working when the app takes over the home page**
- Today `https://crobarlagos.com/`, `/menu` and `/menu/` all return the menu page. Its assets load from `/menu/crobar-logo.png` and `/menu/img/*.jpg`, so the menu files live in a `menu/` folder in `public_html`. The root is probably a copy, an index file or a redirect (Unconfirmed: check in cPanel File Manager).
- Indigo already runs this exact pattern: Next.js app at the domain root, with `/menu/` and `/events/` served as static folders by Apache from `public_html`. **Copy Indigo's working cPanel and `.htaccess` setup for crobarlagos.com.** It isn't in the repo; read it from Indigo's `public_html` in cPanel.
- Cutover steps:
  1. Back up `public_html`.
  2. Leave `public_html/menu/` untouched.
  3. Move any root `index.html` / `index.php` out of `public_html`, because it would shadow the app's `/`.
  4. Create the Node.js app for the domain.
  5. Test with the checks below.
- **Never add a `/menu` route, rewrite or redirect in Next.js.** The links page links to `/menu/` with a plain `<a>` (no `next/link`, no prefetch).
- Done when:
  - `curl -sI https://crobarlagos.com/menu/` → `200` with the menu HTML
  - `curl -sI https://crobarlagos.com/menu/crobar-logo.png` → `200 image/png`
  - `https://crobarlagos.com/` shows the links page
  - `https://crobarlagos.com/menu` (no slash) still reaches the menu

**cPanel deployment** (Indigo's method)
1. You run `npm run build` locally.
2. Copy `public/` → `.next/standalone/public` and `.next/static` → `.next/standalone/.next/static`.
3. Upload `.next/standalone/` to the app root.
4. In cPanel → Setup Node.js App: startup file `server.js`, the Node version matching your local one, and the env vars.
5. Restart.

**cPanel cron jobs** (one per job):
```
*/15 * * * * curl -fsS -H "Authorization: Bearer <paste CRON_SECRET here>" https://crobarlagos.com/api/cron/matchday >> $HOME/logs/crobar-cron.log 2>&1
0 */3 * * *  curl -fsS -H "Authorization: Bearer <paste CRON_SECRET here>" https://crobarlagos.com/api/cron/fixtures >> $HOME/logs/crobar-cron.log 2>&1
0 9 * * 1    curl -fsS -H "Authorization: Bearer <paste CRON_SECRET here>" https://crobarlagos.com/api/cron/nights   >> $HOME/logs/crobar-cron.log 2>&1
```
- The schedule follows the **server's** time zone. Check it with `date` in the cPanel terminal. The nights job must land at 10:00 Lagos (shown here for a UTC server; adjust for others).
- In crontab, `%` must be escaped as `\%`.
- Don't write `$CRON_SECRET` in the command: cron jobs don't see the app's environment variables, so it expands to nothing and every call returns 401.

---

## 11. Privacy and rules

**Consent (Nigeria Data Protection Act 2023, which Indigo's privacy page also cites)**
- Required, unticked: age 18+, and acceptance of the Privacy Policy (plus the Draw Rules when the draw is on).
- Store `privacyAt` + `privacyVersion` and `age18At`.
- Optional, unticked, separate: marketing emails. Store `marketingAt` + `marketingVersion`. **Entering the draw must never depend on the marketing tick** (consent has to be freely given).
- Bump `PRIVACY_POLICY_VERSION` whenever `/privacy` changes (Indigo's `lib/privacy.ts` rule).
- The privacy page must cover: who Crobar is (legal entity and address, Unconfirmed), what's collected (name, phone, email, team, shirt name and number, visits, device code), why, the legal basis, processors (hosting, MongoDB Atlas, Resend, the fixtures feed receives no personal data), retention, rights, and contact.
- Get it reviewed before launch. Indigo's privacy page is still marked as a placeholder.

**Deletion**
- Self-service: the preferences page → "Delete my details" (POST with a signed token).
- Staff: Members → Delete (admin).
- Deleting a member:
  - removes the Member, their Visits and open DrawEntries
  - anonymises `EmailSend` rows (keeps counts)
  - keeps a past `DrawResult` with the name replaced by "Deleted member"
  - writes an `Erasure` row with hashes
  - sends the confirmation email first
- Retention (proposal, Open question 14): delete members with no visit and no email open or click activity for 24 months. Use a monthly cron, with a list to review in admin before the first run.

**Draw rules (the owner's lawyer finalises these)**
- Lagos requires a permit from the Lagos State Lotteries and Gaming Authority before running a promotional competition. Per LSLGA's published guidelines, no promotional competition may run without approval and a licence. Source: lslga.org/wp-content/uploads/2021/12/GUIDELINES-FOR-PROMOTIONAL-COMPETITION.pdf (Unconfirmed whether newer rules apply; confirm with LSLGA).
- The rules page must state:
  - promoter
  - eligibility (18+, Nigerian residents, no staff or families)
  - entry: free, one per person, by joining; no purchase needed
  - draw dates
  - number of prizes and a prize description with no club or kit-maker branding promised unless licensed
  - how the winner is picked (random, witnessed)
  - notification and claim deadline
  - redraw
  - ID check
  - the permit number
  - data use
- **The switch:** `Settings.drawEnabled` (default `false`, admin only, change audited).
  - While it's off: no draw copy anywhere (links page, join, success, emails); `/draw-rules` returns 404; no DrawEntries are created.
  - The jersey preview still works; it's the fun part, not the prize.
  - The admin Draw tab shows a banner.
  - When it's switched on, show a confirm dialog: "Only switch this on once the LSLGA permit is confirmed. Permit reference:" (required text field, stored on the Draw).
- **Bonus entries for visits:** not in v1. They could make entry look "purchase-linked" and need stronger visit proof (Open question 10).

---

## 12. Lessons from Indigo

| # | What happened (Indigo files) | Do this instead |
|---|---|---|
| 1 | A Google Fonts `<link>` was blocked by the site's own CSP, so every page fell back to Times/Arial until fonts were self-hosted (commit 4c7bc10, `app/layout.tsx`). | `next/font` from day 1, and check in DevTools → Network that the fonts are served from your own domain. |
| 2 | Cron jobs failed on cPanel while the endpoints worked when hit by hand. Server console output wasn't visible, so a file log was added (`writeEmailLog` → `email-errors.log`, `lib/email.ts`). The cron example in the code uses `$CRON_SECRET`, which is empty inside crontab: a likely cause (Unconfirmed). | Literal secret in the cron command, `curl -fsS` with output appended to a log file, a `CronRun` collection, and an admin "last run" display. |
| 3 | Every email is BCC'd to a hardcoded team address, and the reply-to is hardcoded (`lib/email.ts:130–132`). | No BCC. Reply-to from `EMAIL_REPLY_TO`. |
| 4 | `appUrl()` silently falls back to the Indigo production domain (`lib/unsubscribe.ts`). | In production, a missing `APP_URL` is an error. |
| 5 | Two forms collect the same personal data (`WalkInForm.tsx`, `WifiConnect.tsx`) into two collections. Wi-Fi marketing opt-ins are stored but never used, and unsubscribe can't reach them (it only updates `Guest`). | One Member record; Wi-Fi is a benefit of joining. |
| 6 | Each token visit copies name, phone, email and consent into a new WalkIn (`tokenCheckIn`, `app/api/walkins/route.ts`). | `Visit` only references the member. |
| 7 | Duplicate visits are blocked only within 10 minutes, so one evening can count as several visits. | Unique `{memberId, lagosDate}`. |
| 8 | The "one reward per phone" check runs *before* the guest upsert and isn't atomic (`phoneSeen` in `formCheckIn`), so two simultaneous sign-ups with the same phone and different emails could both qualify. | Unique index `{drawId, phone}` on DrawEntry: the database enforces it. |
| 9 | One device token per guest (`Guest.deviceToken`, unique). Signing up on a second phone silently logs out the first. | Up to 3 hashes, replacing the oldest. |
| 10 | Staff roles exist but are never checked: any staff account can export the full guest list. | `requireStaff("admin")` on exports, the draw, settings and deletes. |
| 11 | The admin font is `system-ui … Roboto` (`tailwind.config.ts`). | Jost everywhere. |
| 12 | Generic patterns: `animate-fade-up` on whole pages and cards, a gradient claim ticket (`ClaimTicket`), small uppercase tracking labels (`labelCls` in `lib/ui.ts`). | Section 3 rules. |
| 13 | Excel turned phone numbers into scientific notation until the export stored them as text (commit 2a0c30d). | `numFmt "@"` on the phone column from the start. |
| 14 | Tailwind didn't generate classes that only existed in `lib/` files, and buttons collapsed (`tailwind.config.ts` comment). | List every `lib/*` file with classes in `content`. |
| 15 | Docs drifted: the project notes said Vercel while the site ran on cPanel; the README is the create-next-app default; schema comments say "👈 Added" (`models/Guest.ts`, `models/Booking.ts`); the `RateLimit` comment mentions Vercel. | Write a true CLAUDE.md and README in phase 0 and keep them current. |
| 16 | The privacy page is a placeholder and its "Back" link always goes to `/welcome` (`app/privacy/page.tsx`). | Reviewed text; Back goes to the referring page. |
| 17 | `'unsafe-eval'` is in the production CSP (`next.config.mjs`). | Remove it and test. |
| 18 | No automated tests. | Vitest for the match-day engine and dedupe. |
| 19 | Crobar's own menu is Indigo's template with gold swapped in (CSS variables `--purple` and `--plum`; leftover lavender `#CDB8EE`). | Take Crobar's colours and logo, not the template's layout and type. |
| Keep | Things that worked well: race-safe upsert with an 11000 retry (`upsertGuest`); claim-before-send with release on failure (`cron/reminders`); `sendEmail` never throws and has a timeout; hashed device tokens; rightmost X-Forwarded-For; formula-safe CSV; no GET on unsubscribe; the `Sheet` component (portal, focus trap, `inert`, focus return); generic error messages to clients with details in logs only. | Port them. |

---

## 13. Build order

Each phase ends with a clear test for "done". **The owner runs `npm run build`**; the new session must stop and ask them to run it where marked 🔨, and fix any errors before moving on.

| Phase | Scope | Done when |
|---|---|---|
| 0. Skeleton | `create-next-app` (Next 14, TS, Tailwind, App Router); fonts via `next/font` (Jost variable, Big Shoulders Display 800/900, Graduate) with `display: "block"`; colour tokens and pattern; `next.config.mjs` (standalone, unoptimized images, headers, CSP); a static links page with the logo, the `/menu/` link and Privacy; a true README and CLAUDE.md (scope: Crobar only; never add a `/menu` route). | At 360 px wide the page matches section 3. DevTools shows Jost, Big Shoulders Display and Graduate served from your own origin, and no Roboto anywhere in computed styles. 🔨 |
| 1. Data foundation | `lib/db.ts`, all models, `lib/rateLimit.ts`, `lib/validators.ts`, `lib/phone.ts`, `lib/tokens.ts`, `scripts/seed-teams.ts`. | `npm run seed:teams` inserts the team list; Atlas shows the indexes (unique email, unique `{memberId, lagosDate}`, unique dedupeKey, …). 🔨 |
| 2. Jersey moment | `Jersey.tsx` + `TeamPicker.tsx` on `/join`, client only (no submit). | Typing updates the name and number instantly; all 5 patterns render; long names fit; "Other" shows the house shirt; reduced motion removes transforms; it works at 360 px with the keyboard open (sticky and shrunk). |
| 3. Join | `POST /api/join`, the full form, error states, the success screen with Wi-Fi, the device token. | New email → Member + token + (QR) Visit; same email again → no duplicate, "Good to see you again"; invalid phone → field error; 31st request in 10 min from one IP → 429 message; nothing breaks when the Wi-Fi env vars are missing. 🔨 |
| 4. Returning check-in | `POST /api/checkin`, automatic check-in on `/?from=qr`, "Not you?". | Second scan the same day → "already checked in", visitCount unchanged; next day → +1; bad token → form; `/` (normal) never logs a visit. |
| 5. Email foundation | Resend domain verified; `sendEmail`, `EmailSend`, the welcome template, preferences/unsubscribe page and API, one-click. | Welcome email arrives at Gmail and Outlook test inboxes with the shirt block; Gmail shows its Unsubscribe button and one-click works; unsubscribing stops marketing but not welcome or winner emails; failures appear in `EmailSend`. 🔨 |
| 6. Admin core | Login, seed-admin, roles, the Members and Visits tabs, xlsx/CSV exports, staff management. | A host can't reach exports or settings (403); the team filter counts add up; phones in the xlsx look like `+2348031234567`. 🔨 |
| 7. Fixtures | Feed adapter, `cron/fixtures`, "Match teams to feed", Matches tab, manual add, "showing" toggle. | One sync fills 14 days of fixtures for the mapped teams; a manual Super Eagles match appears and suppresses a duplicate feed match; times show correctly in Lagos time whatever the server's time zone. |
| 8. Match-day sender | `cron/matchday`, send-time rule, dedupe, change emails, frequency cap, Vitest tests. | `npm test` passes (cases in section 7); running the cron twice in a row sends each member at most one email; a postponed fixture before send → nothing sent; after send → exactly one change email. 🔨 |
| 9. What's on and Nights | `/whats-on`, the Nights admin, `cron/nights`. | Empty states show; a weekly Night appears on the right days; the weekly email is skipped when there are no Nights. |
| 10. Reviews | `/review`, API, admin tab. | Honeypot submissions aren't saved; the 6th review in 10 min → 429; the average and filters work. |
| 11. Draw (off by default) | Settings switch, DrawEntry on join, rules page, shirt-name approval, run / redraw, winner email. | With the switch off there's no draw text anywhere and `/draw-rules` → 404; on → an entry is created once per member and once per phone (concurrent test); the draw stores the witness, the entry count, a SHA-256 of the sorted entry-id list and the chosen index, so it can be audited later. 🔨 |
| 12. Privacy and hardening | Privacy text, delete-me, Erasure, 404/500 pages, robots (disallow `/admin`, `/api/`, `/unsubscribe`, `/review`, `/join`), sitemap, metadata and OG image, CSP without `unsafe-eval`. | Deleting a member removes their data and leaves an Erasure row; the Lighthouse accessibility score is ≥ 95 on `/`, `/join` and `/whats-on`. 🔨 |
| 13. Deploy | cPanel app, env vars, cron jobs, `/menu` cutover (section 10). | The `curl` checks in section 10 pass; each cron job writes a `CronRun` within its interval; a real end-to-end scan on a phone at the venue works. |

---

## 14. Open questions for the owner (most important first)

1. **Draw permit and prize.** Is the LSLGA permit applied for or granted? What exactly is the prize: an official replica (needs licensing for any crest or kit-maker logo) or a Crobar shirt in team colours? How many winners, how often, and the first draw's end date?
2. **Fonts.** May the app drop Cormorant Garamond (Indigo's display face; it's in Crobar's menu only because the menu came from Indigo's template), keep Jost, and add Big Shoulders Display (headlines) and Graduate (shirt lettering)? Also, as you asked me to flag: Crobar's CSS lists **Roboto as a fallback** in its Jost stack. It's never the main font; the new app removes it.
3. **Marketing consent.** OK to use a separate, unticked "Email me on match days" box (my recommendation, and what Resend's consent rules expect), knowing some members won't tick it?
4. **Venue facts for config and emails:** opening hours (needed for "showing tonight" and visit counting), legal entity and postal address (needed in every marketing email footer), WhatsApp number, social handles, Google review link.
5. **Which matches does Crobar show?** Every fixture of the listed teams, or only matches staff mark "On the big screen"? Should match-day emails go out for matches Crobar isn't showing?
6. **Team list.** Which clubs to offer at launch (my draft is in section 3.3)? Add NPFL clubs?
7. **Email setup.** A new Resend account, or a new domain on Indigo's? Which inbox receives replies? Budget for a paid Resend plan if match-day volume exceeds the free quota (Unconfirmed limits)?
8. **Fixture feed.** Start with football-data.org's free tier (12 competitions; check the commercial-use terms) plus manual cups and Super Eagles, or pay for a feed that includes them?
9. **Wi-Fi.** Should the password be shown only to members (recommended), or to anyone at the venue?
10. **Visit proof.** Is "QR scan + opening hours" enough? If visits will ever earn draw entries or rewards, we need stronger proof, such as a staff code or a rotating QR code.
11. **Staff.** Who needs admin and who needs host access?
12. **Age.** Confirm the 18+ requirement and the wording.
13. **Brand files.** Is there an SVG or vector logo, a mark-only icon (the "C" arcs) for the favicon, and any photos of the screens, the room or the snooker table?
14. **Hosting and retention.** Is crobarlagos.com on the same cPanel account as Indigo? What currently sits at the root of `public_html`? Is a 24-month retention period for inactive members acceptable?
15. **Quiet-day offers.** What will Crobar actually offer on quiet days (snooker, quiz, happy hour, etc.)? None are invented in this brief.
