import { Resend } from "resend";
import dbConnect from "@/lib/db";
import Guest from "@/models/Guest";
import { venueConfig } from "@/lib/venue.config";
import { unsubscribeOneClickUrl, unsubscribePageUrl } from "@/lib/unsubscribe";

const escapeHtml = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Footer with the unsubscribe button. Added to every email by sendEmail(). */
function unsubscribeFooter(email: string) {
  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px 20px 32px;text-align:center;color:#5E5668;font-size:12px;line-height:1.6">
      <p style="margin:0 0 12px">${escapeHtml(venueConfig.name)} · ${escapeHtml(venueConfig.address)}</p>
      <p style="margin:0 0 16px">Don't want news, offers or birthday messages from Indigo?</p>
      <a href="${unsubscribePageUrl(email)}"
         style="display:inline-block;padding:10px 22px;border:1px solid #2D014F;border-radius:999px;color:#2D014F;text-decoration:none;font-weight:bold">
        Unsubscribe
      </a>
      <p style="margin:16px 0 0">You'll still receive confirmations for reservations you make.</p>
    </div>`;
}

type SendEmailOptions = {
  to: string;
  subject: string;
  html: string;
  /**
   * "transactional" (booking confirmations etc.) is always sent.
   * "marketing" (birthday emails, events, offers) is skipped for guests who unsubscribed.
   */
  kind: "transactional" | "marketing";
};

/**
 * Send every email through this function: it adds the unsubscribe button and the
 * List-Unsubscribe headers, and respects opt-outs for marketing email.
 * Returns "sent", "skipped" (guest unsubscribed) or "failed".
 */
export async function sendEmail({ to, subject, html, kind }: SendEmailOptions): Promise<"sent" | "skipped" | "failed"> {
  const email = to.trim().toLowerCase();
  try {
    if (kind === "marketing") {
      await dbConnect();
      if (await Guest.exists({ email, emailOptOut: true })) return "skipped";
    }

    // Initialize inside the function so it doesn't crash the build
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || "team@fortysgroup.com",
      to: email,
      subject,
      html: `<div style="background:#F6F2EC">${html}${unsubscribeFooter(email)}</div>`,
      headers: {
        "List-Unsubscribe": `<${unsubscribeOneClickUrl(email)}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
    if (error) throw error;
    return "sent";
  } catch (err) {
    console.error("Email failed:", err);
    return "failed";
  }
}

/** Indigo-branded email card: purple header + white body. */
function emailLayout(title: string, body: string) {
  return `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#F6F2EC;padding:20px">
          <div style="background:linear-gradient(135deg,#2D014F,#4C01A0);padding:32px;border-radius:20px 20px 0 0;text-align:center">
            <h1 style="color:#fff;font-size:28px;margin:0;font-family:Georgia,serif">${escapeHtml(title)}</h1>
          </div>
          <div style="background:#fff;padding:32px;border-radius:0 0 20px 20px">
            ${body}
            <p style="color:#5E5668;font-size:14px">${escapeHtml(venueConfig.address)}</p>
            <p style="color:#5E5668;font-size:14px">For changes, call ${escapeHtml(venueConfig.phone)}.</p>
            <p style="color:#2D014F;font-family:Georgia,serif;font-size:18px;margin-top:32px">Team Indigo</p>
          </div>
        </div>`;
}

function bookingTable(rows: [string, unknown][]) {
  const tr = rows
    .map(([label, value], i) =>
      i === 0
        ? `<tr><td style="padding:8px 0;color:#5E5668">${label}</td><td style="text-align:right;font-weight:bold;color:#2D014F">${escapeHtml(value)}</td></tr>`
        : `<tr><td style="padding:8px 0;color:#5E5668">${label}</td><td style="text-align:right">${escapeHtml(value)}</td></tr>`
    )
    .join("");
  return `<table style="width:100%;margin:24px 0;border-collapse:collapse">${tr}</table>`;
}

const fmtDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const fmtTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

export async function sendConfirmationEmail(booking: any, guest: any) {
  const result = await sendEmail({
    kind: "transactional",
    to: guest.email,
    subject: `Your table at Indigo is confirmed · ${booking.date}`,
    html: emailLayout(
      "Your table is reserved",
      `<p style="color:#333">Hi ${escapeHtml(guest.firstName)}, we look forward to hosting you.</p>
       ${bookingTable([["Reference", booking.reference], ["Date", booking.date], ["Time", booking.time], ["Guests", booking.partySize]])}`
    ),
  });
  return result === "sent";
}

/** 2-hour reminder, sent by GET /api/cron/reminders. `event` comes from venueConfig.events. */
export async function sendReminderEmail(booking: any, guest: any, event?: string) {
  const message = event
    ? `Don't forget, ${escapeHtml(event)} is happening tonight. We recommend arriving 15 minutes early.`
    : `We're looking forward to hosting you tonight. We recommend arriving 15 minutes early.`;
  const result = await sendEmail({
    kind: "transactional",
    to: guest.email,
    subject: `See you tonight at ${fmtTime(booking.time)} · Indigo`,
    html: emailLayout(
      "See you soon",
      `<p style="color:#333">Hi ${escapeHtml(guest.firstName)}, your table at Indigo is coming up.</p>
       <p style="color:#333">${message}</p>
       ${bookingTable([["Reference", booking.reference], ["Date", fmtDate(booking.date)], ["Time", fmtTime(booking.time)], ["Guests", booking.partySize]])}`
    ),
  });
  return result === "sent";
}
