// app/api/reviews/route.ts
// Public. POST saves a private guest review from /review (staff-only; never published).
// Rate-limited per IP; a filled honeypot (`website`) gets a normal success reply and is not saved.
import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import Review from "@/models/Review";
import { reviewSchema } from "@/lib/validators";
import { normalizePhone, DEFAULT_PHONE_COUNTRY } from "@/lib/phone";
import { isIpRateLimited, tooManyRequests } from "@/lib/rateLimit";

const RATE_LIMIT = { max: 5, windowSeconds: 10 * 60 };
const ok = () => NextResponse.json({ success: true }, { status: 201 });

/** Optional contact: an email, or a phone number (local numbers read as Nigerian). */
function parseContact(raw?: string): { contact?: string; contactType?: "email" | "phone"; invalid?: boolean } {
  const value = raw?.trim();
  if (!value) return {};
  if (value.includes("@")) {
    const email = z.string().email().safeParse(value.toLowerCase());
    return email.success ? { contact: email.data, contactType: "email" } : { invalid: true };
  }
  const phone = normalizePhone(DEFAULT_PHONE_COUNTRY, value);
  return phone ? { contact: phone, contactType: "phone" } : { invalid: true };
}

export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "BAD_REQUEST", message: "Invalid request." }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "VALIDATION_ERROR", message: parsed.error.issues[0].message }, { status: 400 });
  }
  const data = parsed.data;
  if (data.website) return ok(); // honeypot: bots fill every field

  const contact = parseContact(data.contact);
  if (contact.invalid) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "Please enter a valid phone number or email, or leave it blank." },
      { status: 400 }
    );
  }

  try {
    await dbConnect();
    if (await isIpRateLimited(req, "review", RATE_LIMIT.max, RATE_LIMIT.windowSeconds)) {
      return tooManyRequests("Too many reviews from this network. Please try again later.", RATE_LIMIT.windowSeconds);
    }
    await Review.create({
      name: data.name,
      rating: data.rating,
      food: data.food,
      service: data.service,
      atmosphere: data.atmosphere,
      message: data.message || undefined,
      contact: contact.contact,
      contactType: contact.contactType,
    });
    return ok();
  } catch (err) {
    console.error("Review submit failed:", err);
    return NextResponse.json({ code: "SERVER_ERROR", message: "Something went wrong. Please try again." }, { status: 500 });
  }
}
