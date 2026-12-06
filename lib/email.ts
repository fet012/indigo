import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendConfirmationEmail(booking: any, guest: any) {
  try {
    await resend.emails.send({
      from: process.env.EMAIL_FROM || "team@fortysgroup.com",
      to: guest.email,
      subject: `Your table at Indigo is confirmed · ${booking.date}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#F6F2EC;padding:20px">
          <div style="background:linear-gradient(135deg,#2D014F,#4C01A0);padding:32px;border-radius:20px 20px 0 0;text-align:center">
            <h1 style="color:#fff;font-size:28px;margin:0;font-family:Georgia,serif">Your table is reserved</h1>
          </div>
          <div style="background:#fff;padding:32px;border-radius:0 0 20px 20px">
            <p style="color:#333">Hi ${guest.firstName}, we look forward to hosting you.</p>
            <table style="width:100%;margin:24px 0;border-collapse:collapse">
              <tr><td style="padding:8px 0;color:#5E5668">Reference</td><td style="text-align:right;font-weight:bold;color:#2D014F">${booking.reference}</td></tr>
              <tr><td style="padding:8px 0;color:#5E5668">Date</td><td style="text-align:right">${booking.date}</td></tr>
              <tr><td style="padding:8px 0;color:#5E5668">Time</td><td style="text-align:right">${booking.time}</td></tr>
              <tr><td style="padding:8px 0;color:#5E5668">Guests</td><td style="text-align:right">${booking.partySize}</td></tr>
            </table>
            <p style="color:#5E5668;font-size:14px">33 Akerele Rd, Surulere, Lagos (Rooftop)</p>
            <p style="color:#5E5668;font-size:14px">For changes, call 0906 608 0011.</p>
            <p style="color:#2D014F;font-family:Georgia,serif;font-size:18px;margin-top:32px">Team Indigo</p>
          </div>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.error("Email failed:", err);
    return false;
  }
}