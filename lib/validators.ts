// lib/validators.ts
import { z } from "zod";
import { birthdaySchema } from "./birthday";
import { venueConfig } from "./venue.config";

// Defence in depth against stored XSS. Output is always escaped (React, escapeHtml in emails,
// csvCell in exports); this also refuses HTML tags and control characters at the door, while
// still allowing everyday text like "<3", "a > b" or "Table for 2 & a high chair".
const HTML_TAG = /<\s*[a-z!/?]/i;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export const text = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long (max ${max} characters)`)
    .refine((s) => !HTML_TAG.test(s), `${label} can't contain HTML`)
    .refine((s) => !CONTROL_CHARS.test(s), `${label} contains invalid characters`);

export const requiredText = (max: number, label: string) => text(max, label).refine((s) => s.length > 0, `${label} is required`);

const emailField = (message: string) => z.string().trim().toLowerCase().max(254, message).email(message);

/** E.164, e.g. +2348031234567. The booking form normalises with lib/phone.ts before sending. */
const e164 = z.string().trim().regex(/^\+[1-9]\d{6,14}$/, "Please enter a valid phone number");

export const guestDetailsSchema = z.object({
  title: text(10, "Title").optional(),
  firstName: requiredText(60, "First name"),
  lastName: requiredText(60, "Last name"),
  email: emailField("Please enter a valid email address"),
  phone: e164,
  occasion: text(60, "Occasion").optional(),
  occasionOther: text(60, "Occasion").optional(),
  birthday: birthdaySchema.optional(),
  dietary: z.array(text(40, "Dietary note")).max(10).optional(),
  specialRequests: text(500, "Special requests").optional(),
});

// Walk-in capture. Phone format is checked separately with lib/phone.ts (normalizePhone),
// which needs the selected country to interpret local numbers like "0902 459 0000".
export const walkInSchema = z.object({
  venue: z.enum(["indigo"]).default("indigo"),
  firstName: requiredText(60, "First name"),
  lastName: requiredText(60, "Last name"),
  email: emailField("Please enter a valid email address"),
  phoneCountry: z.string().length(2, "Please select a country code"),
  phone: z.string().trim().min(4, "Please enter a valid phone number").max(25),
  birthday: birthdaySchema.optional(),
  consent: z.literal(true, { message: "Please accept the privacy policy to continue" }),
});

export type WalkInInput = z.infer<typeof walkInSchema>;

// Returning visit from a recognised device: only the token saved by /welcome, no form fields.
export const walkInTokenSchema = z.object({
  venue: z.enum(["indigo"]).default("indigo"),
  token: z.string().regex(/^[A-Za-z0-9_-]{32}$/, "Invalid token"),
});

export const createBookingSchema = z.object({
  partySize: z.number().int().min(1).max(venueConfig.booking.maxPartySizeOnline),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Invalid time format (HH:mm)"),
  guest: guestDetailsSchema,
});
// Staff booking from the dashboard ("New reservation"). No online limits: any party size,
// any time, and the daily capacity is not enforced. Phone is normalised with lib/phone.ts.
export const staffBookingSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time"),
  partySize: z.number().int().min(1, "Party size must be at least 1").max(500),
  guest: z.object({
    firstName: requiredText(60, "First name"),
    lastName: requiredText(60, "Last name"),
    email: emailField("Enter a valid email address"),
    phone: z.string().trim().min(4, "Enter a valid phone number").max(25),
    occasion: text(60, "Occasion").optional(),
    specialRequests: text(500, "Special requests").optional(),
  }),
  sendConfirmation: z.boolean().default(true),
});

// Wi-Fi sign-up on the links page (?from=qr). Separate from walk-ins: never creates a visit or
// touches the welcome reward. Phone is normalised with lib/phone.ts in the route.
export const wifiSignupSchema = z.object({
  firstName: requiredText(60, "First name"),
  email: emailField("Please enter a valid email address"),
  phoneCountry: z.string().length(2, "Please select a country code"),
  phone: z.string().trim().min(4, "Please enter a valid phone number").max(25),
  consent: z.literal(true, { message: "Please accept the privacy policy to continue" }),
  marketing: z.boolean().default(false),
});

// Returning device: a Wi-Fi token or a walk-in token (same 32-char format), no form fields.
export const wifiTokenSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{32}$/, "Invalid token"),
});

// Private guest review (/review). Ratings are whole stars 1–5; only the overall one is required.
// `contact` is an optional phone or email (checked in the route). `website` is a honeypot.
const stars = (label: string) =>
  z.number({ message: `Please choose ${label}` }).int().min(1, `Please choose ${label}`).max(5);

export const reviewSchema = z.object({
  name: requiredText(60, "Name"),
  rating: stars("an overall rating"),
  food: stars("a food rating").optional(),
  service: stars("a service rating").optional(),
  atmosphere: stars("an atmosphere rating").optional(),
  message: text(1000, "Message").optional(),
  contact: text(120, "Phone or email").optional(),
  website: z.string().max(200).optional(),
});
