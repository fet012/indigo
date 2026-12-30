# Indigo admin: UI overhaul plan

Give the Indigo staff dashboard the same neat, premium feel as Crobar's, in Indigo's own colours. **Only the look changes. Every feature and the current font stay as they are.**

Written 30 December 2026 from the source code of both projects. Neither dashboard was opened in a browser, so stage 0 starts with screenshots.

## Prompt to start the work

Copy this file into the Indigo folder, open Claude Code there, and paste:

```text
Read indigo-admin-overhaul-plan.md in full, then ADMIN-UI-BRIEF.md and CLAUDE.md.
Where the plan and the brief disagree, the plan wins.

Restyle the staff dashboard (/admin) by following the plan. Use the Crobar admin at
C:\Users\HomePC\Desktop\crobar as a read-only reference for craft, not for colours or fonts.

This is a visual job only. Don't change API routes, requests, data, business rules, permissions
or any guest page. Don't change the font family or add a font. Don't add packages.

Load the impeccable skill before you start, and dataviz before you build the Seats left bar.
Do one stage at a time. After each stage, run the checks in section 8, show me screenshots
at 375px and 1440px, and stop for my review. Start with stage 0.
```

## 1. Boundaries

**May change:** `components/admin/**`, `app/admin/**`, `lib/adminUi.ts`, and new colour names added to `tailwind.config.ts`.

**Must not change:**

- The font. Keep `font-admin` (the device's own system font) and `font-mono` on references and Guest IDs. Sizes and weights change only where section 4 says so.
- API routes, `models/`, emails, and everything in `lib/` except `adminUi.ts`.
- Guest pages, `lib/ui.ts` and `app/globals.css`. Existing Tailwind values are shared with guest pages, so only add new ones.
- What each control does, which requests it sends, and when.
- Limits and rules: 70 guests, staff may exceed it, rewards redeemed once only, Lagos time.

**Before starting:** Indigo has unfinished work that isn't committed, including `ReservationsPanel.tsx` and `BirthdayReward.tsx` (the "birthday treat" wording). Commit it first, so the redesign can be reviewed and undone separately.

## 2. What makes Crobar's admin feel premium

| Crobar does this | Indigo today | Do this in Indigo |
|---|---|---|
| Dark brand-coloured sidebar with the real logo | White sidebar, the word "Indigo" in plain text | Dark indigo sidebar (`night`) with the logo |
| One accent for the current tab and main button | Purple on nav, filters, export and every redeem button | Brass for the current tab only. Solid purple for one main action per area |
| White page, thin lines, almost no boxes | Gray page with bordered cards around everything | White page. Lines separate content, and boxes are kept for dialogs and the reward lookup |
| Large title, quiet labels, strong data | Nearly everything is bold and near-black | Three clear levels of text (section 4) |
| Every control is 44px tall, buttons are pills | Mixed heights and shapes | The same two rules everywhere |
| Phone and email are the strongest text in a row | Already true | Keep, and make everything around them quieter |
| Confirmations and messages match the design | Browser `confirm()` and `alert()` boxes | Styled dialog and messages (section 5) |
| Old results stay visible, dimmed, while new ones load | Walk-ins flashes back to placeholders on every filter | Dim the old rows. Placeholders on first load only |

**Don't copy from Crobar:** green or gold, Jost or Big Shoulders, 4px corners, football elements, or its tabs and wording.

**Don't make it plainer.** The owner reverted a plainer version on 11 December. Removing boxes only works together with the dark sidebar, larger titles and clear text levels, so ship those first.

### Skills

The session logs show that `dataviz` was the only design skill loaded when Crobar's admin was built. Its quality came mostly from strict written design rules. `frontend-design` was used on Crobar's links page, not its admin. This plan writes the same kind of rules down for Indigo.

| Skill | Use it for |
|---|---|
| `impeccable` | Main skill for this job. Treat the dashboard as an "Operate" surface: familiar, precise, restrained. Finish with its `audit` and `polish` playbooks |
| `dataviz` | The Seats left bar only |
| `superpowers:verification-before-completion` | Before saying any stage is done |

Skip `gsap` and `frontend-design`. A tool used mid-service doesn't need animation or a surprising look.

## 3. Colours

Add to `theme.extend.colors` in `tailwind.config.ts`:

```ts
// Staff dashboard only.
desk: {
  line: "#E4DFEA",  // dividers
  field: "#857C91", // input and button borders, 4.0:1 on white
  tint: "#F1EAFA",  // selected rows, guest notes (already used in the dashboard)
  hover: "#FAF8FC", // table row hover
},
```

| Role | Token | Contrast |
|---|---|---|
| Sidebar, login page | `night` `#18012E` | White text 19.4:1 |
| Sidebar text that isn't selected | `plaster` `#EFE6D8` | 15.7:1 on night |
| Current tab, login button | `brass-300` `#E8BF84` with `night` text | 11.3:1 |
| Main action, selected filter, links | `indigo-500` `#4C01A0` | 11.5:1 on white |
| Main text | `gray-950` | |
| Secondary text | `muted` `#5E5668` (exists already) | 7.0:1 on white |

Rules:

- Brass never appears on white (2.5:1), and purple never appears on night (1.7:1).
- Use only `indigo-500`, `indigo-900` and `indigo-950`. Other indigo shades are Tailwind's defaults, not the brand's.
- Status colours keep their meaning: green confirmed, blue seated, gray completed, amber no show, red cancelled. The word is always shown too.
- No gradients, glows or card shadows. Only the search suggestions, dialogs and pop-up messages may have a shadow.

**Logo:** the logo files are purple and black, so they disappear on the dark sidebar. Show `/links/logo.jpg` on a white rounded tile, as the guest site already does on its dark background. Don't recolour it.

## 4. Text levels and shared styles

| Level | Style | Used for |
|---|---|---|
| Page title | 32px bold | One per tab |
| Big number | 32px bold, tabular figures | Stats |
| Section title | 18px bold | Claim a reward, dialogs |
| Key data | 16px bold | Name, time, phone |
| Normal | 14px semibold | Email, buttons, fields, party size |
| Quiet | 14px medium, `muted` | Labels, column headings, dates, hints |

Nothing is smaller than 14px. Use sentence case everywhere, with no all-caps labels.

Replace `lib/adminUi.ts` with this. Existing names are kept, so the panels continue to work while they are restyled one by one.

```ts
// lib/adminUi.ts — staff dashboard styles: dark indigo sidebar, white pages, thin lines.
// Solid purple = the one main action in an area. Brass = the current tab, on dark only.
const press = "transition-[background-color,border-color,color,transform] duration-150 motion-safe:active:scale-[0.98]";
const button = `inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-semibold ${press} disabled:cursor-not-allowed disabled:opacity-50`;

export const admin = {
  h2: "text-[2rem] font-bold leading-tight tracking-tight text-gray-950",
  h3: "text-lg font-bold leading-snug text-gray-950",
  sub: "mt-1 text-sm font-medium text-muted",
  label: "block text-sm font-semibold text-gray-950",

  /** Only for the reward lookup. Tables and stats sit straight on the page. */
  card: "rounded-xl border border-desk-line bg-white",
  statLabel: "text-sm font-medium text-muted",
  statValue: "mt-1 text-[2rem] font-bold leading-none tabular-nums tracking-tight text-gray-950",

  thead: "border-b border-desk-field/50",
  th: "whitespace-nowrap px-3 py-2.5 text-left text-sm font-medium text-muted first:pl-0 last:pr-0",
  td: "px-3 py-4 align-top first:pl-0 last:pr-0",
  tbody: "divide-y divide-desk-line text-sm",
  row: "transition-colors hover:bg-desk-hover",

  btn: `${button} bg-indigo-500 text-white hover:bg-indigo-900`,
  btnOutline: `${button} border border-desk-field bg-white text-gray-950 hover:border-indigo-500 hover:text-indigo-500`,
  btnDanger: `${button} border border-red-700 bg-white text-red-800 hover:bg-red-50`,
  btnIcon: `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-desk-field bg-white text-gray-950 ${press} hover:border-indigo-500 hover:text-indigo-500`,
  btnOnDark: `${button} bg-brass-300 text-night hover:bg-brass-500`,
  link: "inline-flex min-h-[44px] items-center text-sm font-semibold text-indigo-500 underline decoration-indigo-500/40 underline-offset-4 hover:decoration-indigo-500",

  input:
    "h-11 rounded-lg border border-desk-field bg-white px-3 text-base md:text-sm font-semibold text-gray-950 placeholder:font-medium placeholder:text-muted outline-none hover:border-gray-950 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500",
  textarea:
    "rounded-lg border border-desk-field bg-white px-3 py-2.5 text-base md:text-sm font-semibold text-gray-950 placeholder:font-medium placeholder:text-muted outline-none hover:border-gray-950 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500",
  chip: (active: boolean) =>
    `inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold ${press} ${active ? "border-indigo-500 bg-indigo-500 text-white" : "border-desk-field bg-white text-gray-950 hover:border-indigo-500"}`,
  navItem: (active: boolean) =>
    `flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors duration-150 md:w-full md:px-4 ${active ? "bg-brass-300 text-night" : "text-plaster hover:bg-night-lift"}`,

  // globals.css draws a lavender focus ring that is too faint on white. Put these on the wrapper.
  ringLight: "[&_*:focus-visible]:ring-indigo-500 [&_*:focus-visible]:ring-offset-white",
  ringDark: "[&_*:focus-visible]:ring-brass-300 [&_*:focus-visible]:ring-offset-night",

  /** Placeholder bar while data loads. */
  skeleton: "block rounded bg-desk-line motion-safe:animate-pulse",
  dialog:
    "m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] overflow-y-auto whitespace-normal rounded-xl bg-white p-0 text-left font-admin text-gray-950 shadow-soft backdrop:bg-night/70 motion-safe:animate-fade-in",
  // Still used by the old dialogs. Delete once the last one is converted (stage 3).
  scrim: "bg-night/60 motion-safe:animate-fade-in",

  notice: {
    good: "border-green-700 bg-green-50 text-green-900",
    warn: "border-amber-700 bg-amber-50 text-amber-900",
    bad: "border-red-700 bg-red-50 text-red-900",
  },
  noticeBox: "rounded-lg border px-4 py-3 text-sm font-semibold",

  // Contact details: the things staff read out or type back, so they must be the most legible.
  phone: "text-base font-bold text-gray-950 tabular-nums",
  email: "text-sm font-semibold text-gray-950 [overflow-wrap:anywhere]",
  ref: "mt-1 inline-block rounded bg-gray-100 px-1.5 py-0.5 font-mono text-sm font-bold tracking-wide text-gray-950",
  note: "inline-block rounded-lg bg-desk-tint px-2.5 py-1.5 text-sm font-semibold text-indigo-900",
};
```

Three things to handle in the same change:

- `input` now has a fixed height. Give the notes box in New reservation `admin.textarea`, and remove `py-3.5` from the main search field.
- `navItem` is now for a dark background, so the dark sidebar must ship with it (both are in stage 1).
- Fields are 16px on phones, because iPhones zoom the page when a field's text is smaller.

## 5. New shared components

Put these in `components/admin/`. They need no packages.

### `Dialog.tsx`

One dialog for all three existing ones and the confirmations. The browser's own `<dialog>` keeps keyboard focus inside and closes with Escape, which today's dialogs handle only in part.

```tsx
"use client";
// Staff dialog. Native <dialog>: keeps focus inside, closes with Escape, sits above everything.
import { useEffect, useRef } from "react";
import { admin } from "@/lib/adminUi";

export default function Dialog({ labelledBy, onClose, width = "max-w-xl", children }: {
  labelledBy: string;
  onClose: () => void;
  width?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    opener.current ??= document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => {
      // The dialog is usually removed by its parent, so focus has to be handed back here.
      requestAnimationFrame(() => {
        if (!dialog.isConnected && opener.current instanceof HTMLElement) opener.current.focus();
      });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className={`${admin.dialog} ${admin.ringLight} ${width}`}
    >
      {/* The padding lives here, so a click on the dialog itself is always a click outside. */}
      <div className="p-5 sm:p-6">{children}</div>
    </dialog>
  );
}
```

`showModal()` moves focus to the first control. In New reservation, that must still be the Date field: place the Close button after the form fields in the markup, or focus Date in an effect in the parent, which runs after this one.

### `Feedback.tsx`

Replaces `window.confirm()` and `alert()` with almost no change to the surrounding code.

```tsx
"use client";
// Styled replacements for window.confirm() and alert(). Wraps the dashboard once.
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import Dialog from "@/components/admin/Dialog";
import { admin } from "@/lib/adminUi";

type Ask = { title: string; body?: string; action: string; danger?: boolean };
type Feedback = { confirmAction: (ask: Ask) => Promise<boolean>; showError: (text: string) => void };

const Context = createContext<Feedback | null>(null);

export function useFeedback() {
  const value = useContext(Context);
  if (!value) throw new Error("useFeedback needs FeedbackProvider");
  return value;
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [ask, setAsk] = useState<(Ask & { answer: (yes: boolean) => void }) | null>(null);
  const [error, setError] = useState("");

  const confirmAction = useCallback((a: Ask) => new Promise<boolean>((answer) => setAsk({ ...a, answer })), []);
  const value = useMemo(() => ({ confirmAction, showError: setError }), [confirmAction]);
  const reply = (yes: boolean) => {
    ask?.answer(yes);
    setAsk(null);
  };

  return (
    <Context.Provider value={value}>
      {children}
      {ask && (
        <Dialog labelledBy="confirm-title" onClose={() => reply(false)} width="max-w-md">
          <h2 id="confirm-title" className={admin.h3}>{ask.title}</h2>
          {ask.body && <p className="mt-2 whitespace-pre-line text-sm font-medium text-gray-950">{ask.body}</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => reply(false)} className={admin.btnOutline}>Cancel</button>
            <button type="button" onClick={() => reply(true)} className={ask.danger ? admin.btnDanger : admin.btn}>{ask.action}</button>
          </div>
        </Dialog>
      )}
      <div role="alert" className={`fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md ${admin.ringLight}`}>
        {error && (
          <div className={`${admin.noticeBox} ${admin.notice.bad} flex items-center justify-between gap-4 shadow-soft`}>
            <p>{error}</p>
            <button type="button" onClick={() => setError("")} className="h-11 shrink-0 px-2 underline underline-offset-4">Dismiss</button>
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
```

How each call changes:

```ts
// before
if (!confirm(`Redeem the birthday treat for ${name}? This can only be done once.`)) return;
alert("Network error. Please try again.");

// after
if (!(await confirmAction({ title: `Redeem the birthday treat for ${name}?`, body: "This can only be done once.", action: "Redeem" }))) return;
showError("Network error. Please try again.");
```

The new function is called `confirmAction` on purpose. A leftover `confirm()` would still compile and open the browser box, so search for `confirm(` and `alert(` at the end.

There are four confirmations: stop or reopen online bookings, the welcome reward (in the table and in Claim a reward), and the birthday treat. Keep all their facts, including "Check their Guest ID is …". Only "Stop online bookings" uses `danger`.

### Small ones

- **`StatStrip`**: the row of stats, used by Reservations and Walk-ins.
- **`Notice`**: a message box using `noticeBox` and `notice`.
- **`EmptyState`**: a short title and one helpful line, left-aligned. It never adds a button that doesn't exist today.
- **`PageHeader`**: title, subtitle and main action.

Don't build a general-purpose table component. The three tables differ too much, and the shared classes are enough.

## 6. Screen by screen

### Sidebar and phone header (`AdminDashboard.tsx`)

```text
┌──────────────┬───────────────────────────────────────────────────────┐
│ ┌────┐       │ [ Search by name, phone, email or reference         ] │
│ │logo│       │                                                       │
│ └────┘       │ Reservations                        (New reservation) │
│ Service Desk │ Wednesday 30 December 2026                            │
│              │                                                       │
│▐Reservations▌│ (‹)(Today)(›)[date]        Refresh   Export   Stop    │
│ Walk-ins     │                                                       │
│ Wi-Fi        │ Total bookings │ Expected covers │ Seats left │ Canc. │
│              │ 14             │ 46              │ 28 of 70   │ 2     │
│              │                │                 │ ▓▓▓▓▓░░░   │       │
│              │ ───────────────────────────────────────────────────── │
│ staff@…      │ Time     Guest          Contact        Notes   Status │
│ Log out      │ 7:00 PM  Ada Obi        0803 …         Nut…   (Seated)│
└──────────────┴───────────────────────────────────────────────────────┘
```

- Sidebar: `night`, 224px wide, no border. Logo tile 88px, "Service Desk" under it, email and Log out at the bottom in `plaster`.
- Keep the three nav icons. Mark them `aria-hidden`, since each has a text label.
- Page background is white. Keep the 1280px maximum width.
- Put `ringDark` on the sidebar and `ringLight` on `<main>`. Don't put either on the outer wrapper, because they would compete.
- Each tab's title becomes the page's `<h1>`. "Indigo" is no longer a heading.
- Phones: replace the slide-out menu with a dark header holding the logo, Log out and the three tabs, always visible. There are only three, so nothing needs hiding (decision 1).
- Keep tabs mounted once opened, load them on first open, and keep opening Walk-ins from search.

### Reservations

- **Search** stays at the top. Same behaviour, new field style, and `desk-tint` on the highlighted suggestion.
- **Header, first row:** title and date on the left, **New reservation** on the right as the only solid purple button.
- **Header, second row:** previous, Today, next and the date field on the left. Refresh, Export data and Stop online bookings on the right. Stop stays visible because staff need it quickly, using `btnDanger`. Reopen uses `btnOutline`.
- While searching, the second row shows only Clear search and Export data, as now.
- **Stats:** one strip divided by thin vertical lines, two by two on phones. No boxes.
- **Seats left:** add a thin bar showing `capacityUsed / capacity`, capped at 100%. Both values are already calculated. "Full" and "Stopped" still replace the number. The bar is `aria-hidden`, because the number says the same thing.
- **Table:** no outer box or gray heading row. Time and name are strongest, then phone. Party size and occasion are normal text.
- **Notes:** below 1024px, show dietary needs and requests under the guest's details. They are currently hidden on phones and many tablets. This matters most of all the changes, because it can include allergies.
- **Status:** keep the dropdown and its behaviour. Make it a 44px pill in its status colour, with a border at the 700 shade.
- **Finished rows:** completed, no-show and cancelled guests have `muted` names, and cancelled names stay struck through. Phone numbers stay dark.
- **Birthday redeem** becomes `btnOutline`, so it doesn't compete with New reservation.
- **Messages:** closed, full and saved messages use `Notice` with their current details. They mention "+ New Reservation", so update that to match the button's new label.

### Walk-ins

- **Claim a reward** comes first, as now, and is the one boxed area. "Find guest" is solid purple. Once a guest is found, "Redeem" is the solid button and "Find guest" becomes outline.
- **Export Excel** and redeem buttons in rows become outline.
- **Filters:** dates on one line, then guest type and search on the next. On phones they scroll sideways without cutting off the focus ring.
- **Search** gets an `aria-label`, because it only has placeholder text.
- **Visit history** uses `admin.link`, which gives it a 44px touch area.
- **New and Returning** are plain text: "New" semibold, "Returning" in `muted`. Green and blue already mean Confirmed and Seated.
- **Loading:** placeholders only when there are no rows yet. Otherwise keep the old rows at 60% opacity.
- The 5,000-row notice stays.

### Wi-Fi

- Same header, search and table styles. Export CSV becomes outline.
- When loading fails, show only the error. Today "No Wi-Fi sign-ups yet." appears with it, which is wrong.
- When a search finds nothing, say "No sign-ups match that search."

### Dialogs

- All use `Dialog`, with the title on the left and a "Close" text button on the right.
- Export: keep every option. Group them with space and thin lines, not boxes.
- Visit history: name as the title, with phone and email beneath, then the list.
- New reservation: two groups, "Booking" and "Guest". Keep the live "x of 70" line beside the date and guest fields. Show errors above the buttons.

### Login

- `night` background with no card, as in Crobar. White logo tile, "Staff sign-in", then white fields with `plaster` labels.
- The button is `btnOnDark`. A purple button would vanish on this background.
- Errors sit in a `notice.bad` box above the button. Wrap the page in `ringDark`.

### Wording and format changes

These are the only visible text changes. Everything else stays.

| Now | New |
|---|---|
| + New Reservation | New reservation |
| Total Bookings, Expected Covers | Total bookings, Expected covers |
| Seats Left (of 70) | Seats left, with "of 70" beside the number |
| Staff Login, Sign In | Staff sign-in, Sign in |
| 19:30 in Walk-ins and Wi-Fi | 7:30 PM, as in Reservations |

## 7. Stages

Stop after each one for the owner's review.

| Stage | Work | Done when |
|---|---|---|
| 0. Look | Commit the unfinished work. Take "before" screenshots of every tab and dialog at 375px and 1440px, using made-up guests. Save the request list from section 8. | The owner has seen the "before" set and answered section 9 |
| 1. Foundation, shell, login | Colours, `adminUi.ts`, `Dialog`, `Feedback`, small components, sidebar, phone header, login page | The build passes, every tab still works, and it already looks like a different product |
| 2. Reservations | Header, stats, table, status, search, messages | All its states are checked |
| 3. Walk-ins, Wi-Fi, dialogs | Both tabs, the three dialogs, all pop-ups. Delete `scrim`. | No browser `confirm(` or `alert(` remains |
| 4. Finish | `impeccable` audit, then polish. Update the admin notes in `CLAUDE.md`. | Every check in section 8 passes |

## 8. Checks

**Nothing functional changed.** Save this list in stage 0 and compare it after every stage. The addresses must be identical.

```bash
grep -rhoE "/api/[A-Za-z0-9_/?=&{}\$().-]+" components/admin app/admin | sort | uniq -c
```

Then confirm by hand, on test data and never on real guests:

- Change a status, then change it back. "Completed" emails the guest, so use your own address.
- With the network off, a status change goes back to its old value and shows an error.
- Stop and reopen online bookings. Cancelling the question changes nothing.
- Redeem a reward once. A second attempt says it's already redeemed.
- Add a reservation, including one that goes over 70.
- Each export downloads the same file as before.
- Search by keyboard: arrows, Enter and Escape.

**Code:** `npx tsc --noEmit`, `npm run lint` and `npm run build` pass. Indigo has no automated tests, so the checks by hand matter.

**Look:**

- 375, 768, 1024 and 1440px wide, with no sideways page scrolling.
- States: loading, empty, error, full, stopped, search with no results.
- Long names, long emails and a long dietary note.
- Every control reached by keyboard with a clear focus ring, and at least 44px tall.
- Closing a dialog returns focus to the button that opened it.
- Reduced-motion setting on.
- Guest pages look exactly as before.

## 9. Decisions for the owner

**Answered by the owner on 30 December 2026.** These win over sections 3 and 6 where they differ:

- Phone menu: three visible tabs.
- Logo: all white, straight on the dark background with no tile (`public/images/logo-white.svg`; `logo-white-mark.svg` drops the small "By Fortys" line for the phone header).
- Theme: white pages, dark sidebar.
- Phone lists: each guest is a stacked block with everything visible (name, phone, notes, status, buttons). No sideways swiping. Desktop keeps the tables. The switch is at 1280px, not 1024px: beside the sidebar, five columns only fit from there (`stack…` classes in `lib/adminUi.ts`).
- Sign-in page: logo centred above the form.

The original questions:

1. **Phone menu.** Default: three visible tabs, like Crobar. The alternative is to keep the slide-out menu. The top tabs reverted in December were on desktop, where the sidebar stays.
2. **Logo.** Default: the current logo on a white tile. An all-white version would look cleaner on the dark sidebar, if the designer can supply one.
3. **Theme.** Default: light pages with a dark sidebar, like Crobar. No dark mode.

## 10. Not part of this job

These change how the dashboard works, so they are left out. The brief suggests most of them, and any can be a later project:

- One-tap Seat and Complete buttons, undo, or a warning before "Completed" emails the guest
- Automatic refresh and new-booking notices
- Search on every tab, a combined guest profile, or tab and date in the web address
- Grouping by time, late-guest markers, charts and an overview page
- Different access for `admin` and `host`

**Found while reading the code, to fix separately:** when a staff session expires, Walk-ins shows "Couldn't load walk-ins" instead of going to the login page. Changing a status, redeeming a reward and opening Visit history have the same gap.
