import { Resend } from "resend";
import fs from "fs";
import path from "path";
import dbConnect from "@/lib/db";
import Guest from "@/models/Guest";
import { venueConfig } from "@/lib/venue.config";
import { formatGuestCode, isSimpleGuestCode } from "@/lib/guestCode";
import { formatRewardDate } from "@/lib/rewards";
import { appUrl, unsubscribeOneClickUrl, unsubscribePageUrl } from "@/lib/unsubscribe";

const escapeHtml = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// ---------------------------------------------------------------- design
// Inline styles only: email clients (Gmail, Outlook, Apple Mail) strip <style> blocks and classes.
// Tables for layout so Outlook keeps the structure. Calm, fine-dining look: cream page, white card,
// serif headings, hairline rules, one accent colour.
const C = {
  page: "#F6F2EC",
  card: "#FFFFFF",
  ink: "#1F1A24",
  body: "#3D3644",
  muted: "#6E6676",
  rule: "#E6DFD6",
  accent: "#2D014F",
};
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif";

/** Body paragraph. `extra` appends inline CSS (e.g. a smaller, muted note). */
const p = (html: string, extra = "") =>
  `<p style="margin:0 0 16px;font-family:${SANS};font-size:15px;line-height:1.65;color:${C.body};${extra}">${html}</p>`;

const link = (href: string, text: string) =>
  `<a href="${escapeHtml(href)}" style="color:${C.accent};font-weight:bold;text-decoration:underline">${escapeHtml(text)}</a>`;

/** "09024590000" → "0902 459 0000" */
const displayPhone = (n: string) => n.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3");

/** Footer line of the sign-up card and birthday emails: why they got it, without mentioning news or offers. */
const SIGNUP_REASON = "You received this email because you signed up at Indigo.";
const BIRTHDAY_REASON = "You received this email because you shared your birthday with Indigo.";

/** Footer under the card: venue details and the unsubscribe link. Added to every email by sendEmail(). */
function unsubscribeFooter(email: string, reason = "") {
  const unsubscribe = `<a href="${unsubscribePageUrl(email)}" style="color:${C.muted};text-decoration:underline">Unsubscribe</a>`;
  const note = reason
    ? `${reason}<br>
            ${unsubscribe}`
    : `Don't want news, offers or birthday messages from Indigo?
            ${unsubscribe}.<br>
            You'll still receive confirmations for reservations you make.`;
  return `
        <tr><td style="padding:28px 24px 40px;text-align:center;font-family:${SANS};font-size:12px;line-height:1.7;color:${C.muted}">
          ${escapeHtml(venueConfig.name)}<br>
          ${escapeHtml(venueConfig.address)}<br>
          ${escapeHtml(displayPhone(venueConfig.phone))}
          <p style="margin:16px 0 0;font-family:${SANS};font-size:12px;line-height:1.7;color:${C.muted}">
            ${note}
          </p>
        </td></tr>`;
}

/** The same footer for the plain-text version. */
const unsubscribeFooterText = (email: string, reason = "") =>
  [
    "--",
    venueConfig.name,
    venueConfig.address,
    displayPhone(venueConfig.phone),
    "",
    ...(reason
      ? [reason, `Unsubscribe: ${unsubscribePageUrl(email)}`]
      : [
          "Don't want news, offers or birthday messages from Indigo? Unsubscribe:",
          unsubscribePageUrl(email),
          "You'll still receive confirmations for reservations you make.",
        ]),
  ].join("\n");

/** Full HTML document: cream page, centred 560px column (card + footer). */
function emailDocument(card: string, footer: string) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head>
<body style="margin:0;padding:0;background:${C.page}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page}">
    <tr><td align="center" style="padding:32px 12px 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
        ${card}
        ${footer}
      </table>
    </td></tr>
  </table>
</body></html>`;
}

const SEND_TIMEOUT_MS = 8000;

/**
 * Append a line to email-errors.log in the app root (override with EMAIL_LOG_FILE).
 * On the cPanel host console output doesn't reach a log staff can read, so sends are written
 * here too. Never throws: on a read-only filesystem it falls back to console only.
 */
function writeEmailLog(line: string) {
  const file = process.env.EMAIL_LOG_FILE || path.join(process.cwd(), "email-errors.log");
  try {
    fs.appendFileSync(file, `[${new Date().toISOString()}] ${line}\n`);
  } catch (fsErr) {
    console.error(`[email] could not write ${file}:`, fsErr);
  }
}

/** Anything thrown (Error, Resend's { name, message, statusCode } object, string) as readable text with a stack. */
function describeError(err: unknown) {
  if (err instanceof Error) return `${err.name}: ${err.message}\n${err.stack ?? "(no stack)"}`;
  try {
    return `Non-Error thrown: ${JSON.stringify(err)}\n${new Error("captured here").stack}`;
  } catch {
    return `Non-Error thrown: ${String(err)}`;
  }
}

type SendEmailOptions = {
  to: string;
  subject: string;
  html: string;
  /** Plain-text version of the body; the footer is added. Without it, only `html` is passed to Resend. */
  text?: string;
  /** The footer says this (why they got it) instead of mentioning news and offers. */
  reason?: string;
  /**
   * "transactional" (booking confirmations etc.) is always sent.
   * "marketing" (birthday emails, events, offers) is skipped for guests who unsubscribed.
   */
  kind: "transactional" | "marketing";
};

/**
 * Send every email through this function: it adds the unsubscribe link and the
 * List-Unsubscribe headers, and respects opt-outs for marketing email.
 * Returns "sent", "skipped" (guest unsubscribed) or "failed".
 */
export async function sendEmail({ to, subject, html, text, reason, kind }: SendEmailOptions): Promise<"sent" | "skipped" | "failed"> {
  const email = to.trim().toLowerCase();
  try {
    if (kind === "marketing") {
      await dbConnect();
      if (await Guest.exists({ email, emailOptOut: true })) return "skipped";
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;
    if (!apiKey || !from) throw new Error("RESEND_API_KEY and EMAIL_FROM must be set");

    // Created per call so a missing key doesn't break the build.
    const resend = new Resend(apiKey);
    const send = resend.emails.send({
      from,
      to: email,
      bcc: ["team@indigobyfortys.com"],
      // Guest replies go to the Zoho inbox (the send. subdomain has no mailbox).
      replyTo: "team@indigobyfortys.com",
      subject,
      html: emailDocument(html, unsubscribeFooter(email, reason)),
      ...(text && { text: `${text}\n\n${unsubscribeFooterText(email, reason)}\n` }),
      headers: {
        "List-Unsubscribe": `<${unsubscribeOneClickUrl(email)}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
    // Callers (e.g. the booking API) wait for this, so a slow Resend must not hold up the guest.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`timed out after ${SEND_TIMEOUT_MS}ms`)), SEND_TIMEOUT_MS);
    });
    const { data, error } = await Promise.race([send, timeout]).finally(() => clearTimeout(timer));
    if (error) throw error;
    // Logged too, so the file shows whether Resend accepted the email (look the id up in Resend → Emails).
    writeEmailLog(`OK ${kind} "${subject}" to=${email} from=${JSON.stringify(from)} resendId=${data?.id}`);
    return "sent";
  } catch (err) {
    // Never throws: callers (and the guest) carry on. The email body and API key are never logged.
    const details = describeError(err);
    console.error(`[email] "${subject}" to ${email} failed: ${details}`);
    writeEmailLog(
      `FAILED ${kind} "${subject}" to=${email} from=${JSON.stringify(process.env.EMAIL_FROM ?? "(unset)")} ` +
        `apiKeySet=${Boolean(process.env.RESEND_API_KEY)}\n${details}`
    );
    return "failed";
  }
}

/**
 * The white card: INDIGO wordmark, serif heading, body, sign-off. `preheader` is the grey
 * preview line inbox lists show next to the subject (hidden in the email itself).
 * Without one, nothing hidden is added (Gmail warns that hidden text can count as spam).
 */
function emailLayout(title: string, body: string, preheader = "") {
  return `
        <tr><td style="background:${C.card};border:1px solid ${C.rule};border-radius:4px;padding:40px 36px 36px">
${preheader && `          <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${C.card}">${escapeHtml(preheader)}</div>
`}          <p style="margin:0 0 32px;font-family:${SERIF};font-size:13px;letter-spacing:6px;color:${C.accent};text-align:center">INDIGO</p>
          <h1 style="margin:0 0 28px;font-family:${SERIF};font-size:28px;line-height:1.25;font-weight:normal;color:${C.ink};text-align:center">${escapeHtml(title)}</h1>
          ${body}
          <p style="margin:32px 0 0;font-family:${SERIF};font-size:17px;font-style:italic;color:${C.ink}">Team Indigo</p>
        </td></tr>`;
}

/** Label / value rows separated by hairlines (reservation details, reward details). */
function detailsTable(rows: [string, unknown][]) {
  const tr = rows
    .map(
      ([label, value]) => `
            <tr>
              <td style="padding:12px 0;border-top:1px solid ${C.rule};font-family:${SANS};font-size:13px;color:${C.muted}">${escapeHtml(label)}</td>
              <td style="padding:12px 0;border-top:1px solid ${C.rule};font-family:${SANS};font-size:15px;color:${C.ink};text-align:right">${escapeHtml(value)}</td>
            </tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 28px;border-bottom:1px solid ${C.rule}">${tr}</table>`;
}

/** The Guest ID, as the most prominent thing in a reward email: guests say it to claim the reward. */
function guestCodeBox(code: string) {
  // Long names get smaller type so the ID stays on one line on a phone.
  const size = code.length <= 9 ? 30 : code.length <= 12 ? 23 : 16;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px"><tr>
            <td style="background:${C.page};border:2px solid ${C.accent};border-radius:4px;padding:20px 12px;text-align:center">
              <p style="margin:0 0 6px;font-family:${SANS};font-size:14px;font-weight:bold;color:${C.ink}">Your Guest ID</p>
              <p style="margin:0;font-family:${SANS};font-size:${size}px;line-height:1.2;font-weight:bold;letter-spacing:1px;color:${C.accent}">${escapeHtml(formatGuestCode(code))}</p>
              ${isSimpleGuestCode(code) ? `<p style="margin:8px 0 0;font-family:${SANS};font-size:13px;color:${C.muted}">Your first name and the last 4 digits of your phone number</p>` : ""}
            </td></tr></table>`;
}

const fmtDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const fmtTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
const guestsLabel = (n: number) => `${n} ${n === 1 ? "guest" : "guests"}`;

/** `manageToken` is the raw token from createBooking() (only its hash is stored), for the manage-page link. */
export async function sendConfirmationEmail(booking: any, guest: any, manageToken: string) {
  const manageUrl = `${appUrl()}/manage/${encodeURIComponent(manageToken)}`;
  const result = await sendEmail({
    kind: "transactional",
    to: guest.email,
    subject: `Your table at Indigo is confirmed · ${booking.date}`,
    html: emailLayout(
      "Your table is reserved",
      `${p(`Dear ${escapeHtml(guest.firstName)},`)}
          ${p("Thank you for your reservation. We look forward to welcoming you to the rooftop.")}
          ${detailsTable([
            ["Date", fmtDate(booking.date)],
            ["Time", fmtTime(booking.time)],
            ["Party", guestsLabel(booking.partySize)],
            ["Reference", booking.reference],
          ])}
          ${p("Your table is held for 30 minutes past your booking time.", `font-size:14px;color:${C.muted}`)}
          ${p(`Need to cancel? ${link(manageUrl, "Click here to cancel your reservation")}.`, "font-size:14px;margin:0")}`,
      `${fmtDate(booking.date)} at ${fmtTime(booking.time)} · ${guestsLabel(booking.partySize)}`
    ),
  });
  return result === "sent";
}

/** 2-hour reminder, sent by GET /api/cron/reminders. `event` comes from venueConfig.events. */
export async function sendReminderEmail(booking: any, guest: any, event?: string) {
  const message = event
    ? `Don't forget, ${escapeHtml(event)} is happening tonight. We recommend arriving 15 minutes early.`
    : `We're looking forward to hosting you tonight. We recommend arriving 15 minutes early.`;
  // Opens WhatsApp with the reservation filled in, so staff can find and cancel it.
  const cancelText = `Hi Indigo, I can no longer make my reservation ${booking.reference} (${booking.date} at ${booking.time}).`;
  const result = await sendEmail({
    kind: "transactional",
    to: guest.email,
    subject: `See you tonight at ${fmtTime(booking.time)} · Indigo`,
    html: emailLayout(
      "See you tonight",
      `${p(`Dear ${escapeHtml(guest.firstName)},`)}
          ${p(`Your table at Indigo is coming up. ${message}`)}
          ${detailsTable([
            ["Date", fmtDate(booking.date)],
            ["Time", fmtTime(booking.time)],
            ["Party", guestsLabel(booking.partySize)],
            ["Reference", booking.reference],
          ])}
          ${p(`<strong>No longer coming?</strong> Please let us know so we can release your table: call or WhatsApp us on ${link(`https://wa.me/${venueConfig.whatsapp}?text=${encodeURIComponent(cancelText)}`, displayPhone(venueConfig.phone))}.`)}
          ${p("Running late or need to change something? Reach us on the same number.", `font-size:14px;color:${C.muted};margin:0`)}`,
      `Your table is at ${fmtTime(booking.time)} tonight`
    ),
  });
  return result === "sent";
}

/**
 * Sent when staff mark a booking "completed" (PATCH /api/admin/bookings/[id]).
 * "marketing": it invites a return visit, so guests who unsubscribed don't get it.
 */
export async function sendThankYouEmail(booking: any, guest: any) {
  const result = await sendEmail({
    kind: "marketing",
    to: guest.email,
    subject: "Thank you for visiting Indigo",
    html: emailLayout(
      "Thank you for visiting",
      `${p(`Hi ${escapeHtml(guest.firstName)}, thank you for dining with us. We'd love to see you again soon.`)}
          ${p(`How was your experience? Let us know on WhatsApp: ${link(`https://wa.me/${venueConfig.whatsapp}`, venueConfig.phone)}.`, "margin:0")}`,
      "We'd love to hear how your evening was."
    ),
  });
  return result === "sent";
}

/**
 * Birthday email with a complimentary appetizer, sent by GET /api/cron/birthdays on the
 * guest's birthday. "marketing": guests who unsubscribed don't get it.
 * `validUntil` is the last moment the reward can be redeemed (end of day, Lagos time).
 */
export async function sendBirthdayEmail(guest: { email: string; firstName: string; lastName: string; guestCode: string }, validUntil: Date) {
  const until = validUntil.toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", weekday: "long", day: "numeric", month: "long" });
  const result = await sendEmail({
    kind: "marketing",
    to: guest.email,
    subject: `Happy birthday, ${guest.firstName}`,
    // Plain on purpose, like sendWelcomeRewardEmail(): no photo and no offer wording, so Gmail is
    // less likely to file it under Promotions. No hidden preview line either.
    html: emailLayout(
      `Happy birthday, ${guest.firstName}`,
      `${p("All of us at Indigo wish you a wonderful birthday. We'd love to celebrate with you, so there's an appetizer waiting for you at the rooftop this week.")}
          ${guestCodeBox(guest.guestCode)}
          ${detailsTable([
            ["Name", `${guest.firstName} ${guest.lastName}`],
            ["Includes", "One appetizer"],
            ["Use it by", until],
          ])}
          ${p("Give your host your Guest ID before you order. It can be used once.")}
          ${p(`Coming with friends? ${link(`${appUrl()}/reservations`, "Reserve your table")}.`, "margin:0")}`
    ),
    reason: BIRTHDAY_REASON,
  });
  return result === "sent";
}

/**
 * The card for a first-time walk-in (sent by POST /api/walkins when the guest is new).
 * Transactional: the guest just asked for it at check-in. Staff redeem it from the Walk-ins tab.
 * Deliberately as plain as the reservation confirmation (no images, no offer wording, code shown
 * like a booking reference), so Gmail doesn't file it under Promotions. Keep the two alike.
 */
export async function sendWelcomeRewardEmail(guest: { email: string; firstName: string; lastName: string; guestCode: string }, issuedAt: Date, validUntil: Date) {
  const code = formatGuestCode(guest.guestCode);
  const intro = "This is the card you requested when you signed up at Indigo.";
  const howTo = "It covers one appetizer on your next visit. Give your host the card code before you order.";
  const note = "The card can be used once.";
  const rows: [string, string][] = [
    ["Name", `${guest.firstName} ${guest.lastName}`],
    ["Card code (Guest ID)", code],
    ["Issued", formatRewardDate(issuedAt)],
    ["Expiry date", formatRewardDate(validUntil)],
  ];
  const result = await sendEmail({
    kind: "transactional",
    to: guest.email,
    subject: `${guest.firstName}, your card for Indigo is ready`,
    html: emailLayout(
      "Your card is ready",
      `${p(`Dear ${escapeHtml(guest.firstName)},`)}
          ${p(intro)}
          ${detailsTable(rows)}
          ${p(howTo)}
          ${p(note, `font-size:14px;color:${C.muted};margin:0`)}`
    ),
    reason: SIGNUP_REASON,
    text: [
      `Dear ${guest.firstName},`,
      intro,
      rows.map(([label, value]) => `${label}: ${value}`).join("\n"),
      howTo,
      note,
      "Team Indigo",
    ].join("\n\n"),
  });
  return result === "sent";
}
