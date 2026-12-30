# Indigo staff dashboard: UI design brief

Handoff for an AI or designer improving **only the admin UI** of Indigo by Fortys, a rooftop restaurant and bar in Lagos. Written from the source code on 30 December 2026. The dashboard was not opened in a browser for this brief, so get screenshots before judging the visuals.

## 1. The task

The owner finds the current admin UI too basic. Propose, then build, a more polished and capable interface without changing how the business logic works.

**In scope**

- `app/admin/**` (page, layout, login)
- `components/admin/**`
- `lib/adminUi.ts` (shared admin class strings)
- Additions to `tailwind.config.ts`, if needed. Existing tokens are shared with guest pages, so add new ones and don't change values.

**Out of scope**

- All guest pages: `/`, `/reservations`, `/welcome`, `/manage`, `/privacy`, `/unsubscribe`
- `lib/ui.ts`, `app/globals.css`, `components/links/`, `components/reservations/` (guest styling)
- API routes, database models, emails, capacity rules and reward rules. If a UI idea needs new data, list it separately for the owner to approve.

## 2. Who uses it

- Reception and floor staff (the UI calls it the "Service Desk"), often mid-service with a guest in front of them or on the phone.
- The owner has said receptionists have no time to type full details, so search suggests guests from two letters.
- Opening hours are Tuesday to Sunday, 16:00 to 24:00. Monday is closed.
- Online bookings are limited to 70 guests a day in total. There are no per-time limits.

Most frequent jobs, inferred from the features:

1. See who is coming today, and when.
2. Find a guest by name, phone, email, reference or Guest ID.
3. Mark a booking as seated, completed, no show or cancelled.
4. Add a reservation taken by phone.
5. Redeem a welcome or birthday reward.
6. Stop online bookings for a date.
7. Export data to Excel.

## 3. How it was built

### Stack

| Area | What is used |
|---|---|
| Framework | Next.js 14 (App Router), React 18, TypeScript |
| Styling | Tailwind CSS 3.3, no Tailwind plugins |
| Components | All hand-written. No shadcn/ui, Radix, MUI or Headless UI |
| Icons | Inline SVG paths (24px outline, 2px stroke). No icon package |
| Charts | None |
| Animation | CSS only, through Tailwind keyframes. No animation library |
| Tables, forms, state | Plain `<table>`, native inputs, React `useState` and `fetch`. No table, form or data-fetching library |
| Login | Email and password, 7-day session cookie |
| Hosting | cPanel Node.js app, `output: "standalone"`, no image optimiser |

### Claude Code skills and plugins

These are AI authoring tools. None is a dependency of the app.

| Skill or plugin | Role in the admin UI | Evidence |
|---|---|---|
| None recorded | The original dashboard, 6 to 11 December 2026 | Built before the design skills below were installed. Session logs from that period are not available |
| `impeccable` | The 26 December visual refresh | Invoked to "polish and animate the whole Indigo Reservations UI"; the refresh commit made that night changed the admin files |
| `find-skills` | Used just before `impeccable` to look for design skills | Session log |
| `superpowers` (`systematic-debugging`) | Used in the session that fixed and extended the Excel export | Session log. A debugging process, not a design skill |
| `frontend-design` | **Not used on admin** | Used for the guest links page, in a request that excluded changes to admin logic |
| `gsap-*`, `hyperframes`, `astro`, `claude-mem` | **No recorded use on admin** | Installed on the machine only |

So the dashboard has had one skill-assisted polish pass, and no recorded design process of its own.

### Design history

- **6 to 10 December:** first dashboard, with a sidebar, white cards and purple accents.
- **11 December:** replaced by a plainer version with top tabs and black text. **Reverted the same day** to the original sidebar layout, keeping the system font and high-contrast text. Treat this as a warning against making it plainer.
- **26 December:** removed card and button shadows and uppercase labels, added loading skeletons, short transitions and larger mobile menu targets.
- **27 December onwards:** search suggestions, export dialog, Guest IDs, reward lookup and reward expiry.

## 4. Current visual system

### Colours

| Use | Value |
|---|---|
| Primary action, active state | `#4C01A0` (hover `#3A0180`) |
| Active nav item, highlighted search row, guest note | `#F1EAFA` background |
| Wordmark, note text | `#2D014F` |
| Page background | `#F8F7FA` |
| Cards, sidebar, tables | `#FFFFFF` with a `gray-200` border |
| Text | `gray-950`, `gray-900`, `gray-800` |
| Login background, dialog backdrop | `#18012E` (backdrop at 60%) |
| Confirmed | green 50 / 300 / 900 |
| Seated | blue 50 / 300 / 900 |
| Completed | gray 100 / 300 / 950 |
| No show | amber 50 / 300 / 900 |
| Cancelled | red 50 / 300 / 900 |

The guest site also uses brass (`#D39A55`, `#E8BF84`), plaster (`#EFE6D8`) and lavender (`#C6A2F7`). The dashboard uses none of these, apart from an inherited lavender focus ring.

Tailwind note: the config overrides only `indigo-500`, `indigo-900` and `indigo-950`. Other indigo shades are Tailwind's defaults and will look off-brand.

### Type

- System font (`font-admin`): Segoe UI on Windows, Roboto on Android.
- Page title 28px bold; stat number 24px, or 30px from 768px, bold with tabular figures.
- Guest name and phone 15px bold; almost everything else 14px semibold or bold.
- Booking references and Guest IDs are monospace on a gray chip.

### Shape, spacing and motion

- Radius: 12px cards and dialogs, 8px buttons and inputs, full pills for filters, 16px login card.
- Flat: only the search suggestion list has a shadow.
- Content width up to 1280px, with 16px page padding on mobile and 32px from 768px.
- Table cells have 16px vertical padding. Rows are two or three lines tall.
- Buttons shrink to 98% when pressed. Dialogs fade up in 320ms, tabs fade in 200ms, and the sidebar slides in 300ms. Entrance animations respect reduced-motion settings.

### Shared classes (`lib/adminUi.ts`)

`h2`, `sub`, `card`, `statLabel`, `statValue`, `thead`, `th`, `td`, `btn`, `btnOutline`, `input`, `navItem(active)`, `chip(active)`, `skeleton`, `dialog`, `scrim`, `phone`, `email`, `ref`.

Core recipes, for reference:

```ts
card: "rounded-xl border border-gray-200 bg-white"
btn: "inline-flex items-center justify-center gap-2 rounded-lg bg-[#4C01A0] px-4 py-2.5 text-sm font-semibold text-white ... hover:bg-[#3A0180] active:scale-[0.98] disabled:opacity-60"
btnOutline: "... rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-gray-950 ... hover:border-[#4C01A0] hover:text-[#4C01A0]"
input: "rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-950 ... focus:ring-2 focus:ring-[#4C01A0]"
phone: "text-[15px] font-bold text-gray-950 tabular-nums"
```

There are no shared React components for buttons, dialogs, stat cards, tables or alerts. Each panel repeats that markup.

## 5. Screens

### Login (`/admin/login`)

White card centred on solid dark indigo. It has the title "Staff Login", email, password, an error box and one button. There is no logo or password reveal.

### Shell (`AdminDashboard.tsx`)

```text
┌────────────────┬──────────────────────────────────────────────┐
│ Indigo         │ [ Search by name, phone, email or reference ]│
│ Service Desk   │                                              │
│                │ Reservations            ‹ Today › Date  ...  │
│ Reservations   │ Wednesday 30 December                        │
│ Walk-ins       │ [stat] [stat] [stat] [stat]                  │
│ Wi-Fi          │ ┌──────────────────────────────────────────┐ │
│                │ │ Time  Guest  Contact  Notes  Status      │ │
│ Logged in as   │ │ ...                                      │ │
│ Log out        │ └──────────────────────────────────────────┘ │
└────────────────┴──────────────────────────────────────────────┘
```

- The sidebar is 256px wide and always open from 768px. Below that it becomes a slide-in drawer under a fixed top bar.
- The three tabs are client state at one URL. Opened tabs stay mounted, so filters survive switching. A refresh returns to Reservations.
- The search bar belongs to the Reservations tab only.

### Reservations (`ReservationsPanel.tsx`, `GuestSearch.tsx`)

- **Search:** suggestions from two letters, with arrow-key support. Each shows name, phone, email and the most relevant booking. Picking a guest replaces the table with their bookings across all dates. Picking a guest with no bookings opens Walk-ins.
- **Header controls:** previous day, Today, next day, date picker, Refresh, Export data, Stop/Reopen online bookings, + New Reservation. Below 1536px they sit under the title.
- **Banners:** red when staff have stopped online bookings, amber when the 70-guest limit is reached, green for a saved action.
- **Stats:** Total Bookings, Expected Covers, Seats Left (of 70), Cancelled. Seats Left can also read "Full" or "Stopped".
- **Table:** Time; Guest (name, party size, occasion, birthday redeem button); Contact (phone, email, reference); Notes (dietary and requests); Status.
- **Status:** a coloured native dropdown. It saves on change and rolls back on failure.
- **Loading:** today's list arrives with the page. Loaded days are cached and the neighbouring days prefetched.

### Walk-ins (`WalkInsPanel.tsx`, `RewardLookup.tsx`)

- **Claim a reward:** staff type a Guest ID such as `NGOZI-2222`, see the guest, then redeem.
- **Filters:** Today, Yesterday, Last 7 days, Last 30 days, All time; All guests, New, Returning; plus a separate search box.
- **Stats:** Check-ins, Unique guests, New guests, Returning guests.
- **Table:** When; Guest (visit number, Guest ID, "Visit history" link); Contact; Visits (new or returning, visit count, whether they have reserved); Reward (redeem button, redeemed, or expiry).
- **Export Excel** follows the current filters.

### Wi-Fi (`WifiPanel.tsx`)

Title, Export CSV, search, and a table of When, Guest, Contact and Marketing (Yes/No). No stats or filters.

### Dialogs

- **New reservation:** date, time, guests, a live "x of 70 already booked" line, name, phone, email, occasion, notes, and an "email the guest" checkbox. Staff may exceed 70.
- **Export reservations:** period, which date to use, status, and an option to leave out unsubscribed guests.
- **Visit history:** a guest's check-ins, newest first.
- **Confirmations and many errors** use the browser's own `confirm()` and `alert()` boxes.

## 6. Why it feels basic

Ordered by likely effect on staff.

**Service problems**

1. **Dietary needs and special requests disappear below 1024px.** The Notes column is hidden and, unlike contact details, isn't repeated under the guest's name. Phone and many tablet users never see them.
2. **The list doesn't update itself.** New online bookings appear only after Refresh, a date change or a page reload.
3. **The day has no shape.** Every row looks the same. Nothing marks the current time, the next arrivals, late guests or busy periods.
4. **Status changes are easy to get wrong.** The most common action is a small dropdown with no undo. Choosing "Completed" immediately triggers a thank-you email (unless the guest unsubscribed), without telling staff.
5. **Search is not global.** It vanishes on Walk-ins and Wi-Fi, which have their own weaker search boxes.

**Visual and structural problems**

6. **Flat hierarchy.** Nearly all text is bold or semibold near-black at 14 to 15px, so nothing stands out.
7. **Crowded header.** Up to eight controls sit together. Daily navigation, occasional export and the serious "Stop online bookings" action have similar weight.
8. **Plain stat cards.** Four identical boxes with no trend, progress or link. "Seats Left" is a capacity measure and could show fill.
9. **Little brand presence.** There is no logo, only the word "Indigo" in a system font.
10. **Repeated loud buttons.** Solid purple redeem buttons can fill the Walk-ins table and compete with the page's main action.
11. **Browser pop-ups** for confirmations and errors look unfinished and block the page.
12. **Bare empty states.** One line of text, with no next step.
13. **No guest profile.** Bookings, visits and rewards for one person are spread across tabs.
14. **Inconsistencies:** "Export data", "Export Excel" and "Export CSV"; title case and sentence case; 12-hour times in Reservations and 24-hour in Walk-ins; two styles of dialog close button.

**Accessibility problems**

15. Dialogs don't trap focus or return it when closed, and Visit history doesn't move focus into the dialog.
16. The keyboard focus ring on buttons is lavender `#C6A2F7`, about 2.1:1 against white. The usual minimum is 3:1.
17. Input borders (`gray-300`) are about 1.5:1 against white.
18. Some targets are small for touch, such as the "Visit history" text link.
19. The Walk-ins search box has only a placeholder, with no label.

## 7. Suggested direction

These are recommendations, not decisions the owner has made.

**Aim:** a calm, precise service tool that clearly belongs to Indigo. Better hierarchy and faster actions matter more than decoration.

**First: presentation only, using existing data**

- Show dietary needs and requests at every screen size.
- Group the day by time, highlight the next arrivals, and mark guests past the 30-minute grace period.
- Put a one-tap next action on each row (Confirmed → Seat, Seated → Complete), with other statuses in a menu.
- Replace browser pop-ups with styled confirmations and toasts. Say when an action will email the guest.
- Move search into the shell so it works from every tab.
- Split the header into date navigation, one primary action, and a "More" menu for export and stopping bookings.
- Turn Seats Left into a capacity meter against 70.
- Use weight and size deliberately: name, time and phone strong, the rest quieter.
- Bring in the logo, and use dark indigo or a small brass accent sparingly.
- Build shared Button, Dialog, StatCard, StatusControl, Toast, EmptyState and DataTable components.
- Use cards instead of a squeezed table on phones.

**Next: small functional additions**

- Automatic refresh with a "3 new reservations" notice. The existing list endpoint can be polled.
- Tab and date in the URL, so refresh and the back button work.
- A guest side panel combining bookings, visits and rewards.

**Later: needs API or data work and the owner's approval**

- An overview with covers by day, busy hours, and new versus returning guests.
- Showing data already stored but not displayed: booking source (web or staff), confirmation email status, and each booking's change history.
- VIP flags, no-show counts and staff notes. The `Guest` model has these fields, but nothing in the app fills them in today.
- Birthday notices for staff. The owner has raised this question.
- Different access for the `admin` and `host` roles. Both exist, but the dashboard shows both the same screens.

## 8. Rules to keep

**Design**

- Keep the sidebar layout unless the owner agrees otherwise. The top-tab version was already reverted.
- Phone, email, reference and Guest ID must stay the most legible details. Staff read them aloud and type them back.
- No Cormorant or other guest display fonts in the dashboard.
- No low-contrast gray text.
- Indigo only. No multi-brand features; Crobar is a separate project.

**Behaviour**

- Only confirmed and seated guests count towards the 70 limit. Expected Covers also includes completed and no-show bookings, so the two figures can differ.
- Staff bookings may exceed 70. Warn, never block.
- Stopping online bookings affects one date and never blocks staff.
- Rewards can be redeemed once only. Keep a confirmation step, and handle "already redeemed" and "expired" replies.
- Keep the redirect to login when a session expires, optimistic status updates with rollback, day caching, and loading tabs on first open.
- All dates and times are Lagos time (UTC+1, no daylight saving).

**Technical**

- Admin class strings must live in `lib/adminUi.ts`, `components/` or `app/`. Tailwind scans only two files in `lib/`, so classes elsewhere there are never generated.
- The security policy blocks outside scripts, styles and fonts. Self-host fonts with `next/font`, and install packages rather than using a CDN.
- Prefer few dependencies. Icons (such as `lucide-react`) or accessible primitives (Radix) are reasonable; justify anything larger.
- Shared hosting is slow: each database query takes about 0.2 seconds. Avoid extra requests, and poll gently.
- `components/links/Sheet.tsx` already handles focus trapping for guest modals. Study it before writing an admin dialog, but don't restyle it.

## 9. Files and endpoints

| File | Lines | Purpose |
|---|---|---|
| `app/admin/page.tsx` | 13 | Checks the session, loads today's list |
| `app/admin/login/page.tsx` | 43 | Login |
| `components/admin/AdminDashboard.tsx` | 99 | Sidebar, tabs, mobile header |
| `components/admin/ReservationsPanel.tsx` | 407 | Reservations tab |
| `components/admin/GuestSearch.tsx` | 158 | Search with suggestions |
| `components/admin/WalkInsPanel.tsx` | 339 | Walk-ins tab and visit history |
| `components/admin/WifiPanel.tsx` | 86 | Wi-Fi tab |
| `components/admin/RewardLookup.tsx` | 112 | Claim a reward |
| `components/admin/BirthdayReward.tsx` | 47 | Birthday redeem button |
| `components/admin/WelcomeRewardNote.tsx` | 11 | Welcome reward expiry line |
| `components/admin/NewReservationDialog.tsx` | 173 | Staff booking form |
| `components/admin/ExportDialog.tsx` | 162 | Export filters |
| `components/admin/SkeletonRows.tsx` | 24 | Loading rows |
| `lib/adminUi.ts` | — | Shared admin classes |

| Endpoint | Use |
|---|---|
| `GET /api/admin/bookings?date=` / `?q=` / `?guest=` | List or search bookings |
| `POST /api/admin/bookings` | New staff booking |
| `PATCH /api/admin/bookings/[id]` | Change status |
| `GET /api/admin/suggest?q=` | Search suggestions |
| `GET`, `PUT /api/admin/closures` | Stop or reopen online bookings |
| `GET /api/admin/export` | Reservations Excel file |
| `GET /api/admin/walkins` | Walk-ins, stats, and Excel with `format=xlsx` |
| `GET /api/admin/walkins/[id]/visits` | Visit history |
| `PATCH /api/admin/walkins/[id]/redeem` | Redeem the welcome reward |
| `GET /api/admin/rewards?code=` | Find a guest by Guest ID |
| `PATCH /api/admin/guests/[id]/birthday-reward` | Redeem the birthday reward |
| `GET /api/admin/wifi` | Wi-Fi sign-ups, and CSV with `format=csv` |

Fields available on each reservation row: `_id, date, reference, partySize, time, status, occasion, specialRequests, dietary[], guest { _id, title, firstName, lastName, phone, email, birthdayReward }`.

## 10. What to deliver

1. A short critique based on screenshots, confirming or correcting section 6.
2. A proposed direction, with mockups of Reservations on desktop and phone, for the owner to approve **before** any code.
3. Tokens and shared components first, then Reservations, Walk-ins, Wi-Fi, dialogs and login.
4. Checks at 375, 768, 1024 and 1440px, by keyboard, with reduced motion, and in loading, empty, error, full and stopped states.

**Ask the owner for**

- Screenshots of each tab and dialog on desktop and phone, using made-up guests. Real screens show names, phone numbers and emails.
- Which devices staff use at the desk and on the floor.
- One or two dashboards they like.
- Whether to keep the light theme or offer a dark one for evening service.
