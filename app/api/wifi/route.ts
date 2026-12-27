// app/api/wifi/route.ts
// Public. Guest Wi-Fi for the links page (/?from=qr). Two kinds of POST:
//   - Form sign-up: { firstName, email, phoneCountry, phone, consent, marketing }
//     Saves one WifiSignup and returns a `deviceToken` for the browser, plus the Wi-Fi details.
//   - Returning device: { token } (Wi-Fi or walk-in token), or { device: true } to use the walk-in cookie. Read only.
// Never touches WalkIn or Guest, never logs a visit, never affects the welcome reward.
// WIFI_NAME / WIFI_PASSWORD are read here at request time and only returned after success;
// if either is missing, `wifi` is null and the page says "Please ask our staff".
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import WifiSignup from "@/models/WifiSignup";
import Guest from "@/models/Guest";
import { wifiSignupSchema, wifiTokenSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/phone";
import { isIpRateLimited, tooManyRequests } from "@/lib/rateLimit";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy";
import { deviceTokenFromCookie } from "@/lib/walkinCookies";
import { generateDeviceToken, hashToken } from "@/lib/tokens";

export const dynamic = "force-dynamic";

// Generous: guests on the venue Wi-Fi/4G share public IPs.
const RATE_LIMIT = { max: 30, windowSeconds: 10 * 60 };

function wifiDetails() {
  const name = process.env.WIFI_NAME?.trim();
  const password = process.env.WIFI_PASSWORD;
  return name && password ? { name, password } : null;
}

const noStore = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "BAD_REQUEST", message: "Invalid request." }, { status: 400 });
  }

  try {
    await dbConnect();
    if (await isIpRateLimited(req, "wifi", RATE_LIMIT.max, RATE_LIMIT.windowSeconds)) {
      return tooManyRequests("Too many requests from this network. Please try again shortly.", RATE_LIMIT.windowSeconds);
    }
    return body && typeof body === "object" && ("token" in body || "device" in body) ? await tokenAccess(body) : await formSignup(body);
  } catch (err) {
    console.error("Wi-Fi sign-up failed:", err);
    return NextResponse.json({ code: "SERVER_ERROR", message: "Something went wrong. Please try again." }, { status: 500 });
  }
}

async function tokenAccess(body: unknown) {
  const unknownDevice = () =>
    NextResponse.json({ code: "UNKNOWN_DEVICE", message: "Please fill in the form." }, { status: 401 });
  const token = wifiTokenSchema.safeParse(body).data?.token ?? deviceTokenFromCookie();
  if (!token) return unknownDevice();
  const hash = hashToken(token);

  // Read-only lookups: a recognised device just gets the details again. Nothing is written.
  const known = (await WifiSignup.exists({ deviceToken: hash })) || (await Guest.exists({ deviceToken: hash }));
  if (!known) return unknownDevice();
  return NextResponse.json({ success: true, wifi: wifiDetails() }, { headers: noStore });
}

async function formSignup(body: unknown) {
  const parsed = wifiSignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: parsed.error.issues[0].message }, { status: 400 });
  }
  const data = parsed.data;
  const phone = normalizePhone(data.phoneCountry, data.phone);
  if (!phone) {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: "Please enter a valid phone number." }, { status: 400 });
  }

  const deviceToken = generateDeviceToken();
  await WifiSignup.create({
    firstName: data.firstName,
    phone,
    phoneCountry: data.phoneCountry.toUpperCase(),
    email: data.email,
    consentAt: new Date(),
    privacyVersion: PRIVACY_POLICY_VERSION,
    marketingOptIn: data.marketing,
    deviceToken: hashToken(deviceToken),
  });

  return NextResponse.json({ success: true, deviceToken, wifi: wifiDetails() }, { status: 201, headers: noStore });
}
