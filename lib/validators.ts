// lib/validators.ts
import { z } from "zod";
import { birthdaySchema } from "./birthday";

export const guestDetailsSchema = z.object({
  title: z.string().optional(),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(10, "Please enter a valid phone number"),
  occasion: z.string().optional(),
  occasionOther: z.string().optional(),
  birthday: birthdaySchema.optional(),
  dietary: z.array(z.string()).optional(),
  specialRequests: z.string().max(500, "Special requests cannot exceed 500 characters").optional(),
});

// Walk-in capture. Phone format is checked separately with lib/phone.ts (normalizePhone),
// which needs the selected country to interpret local numbers like "0902 459 0000".
export const walkInSchema = z.object({
  venue: z.enum(["indigo"]).default("indigo"),
  firstName: z.string().trim().min(1, "First name is required").max(60),
  lastName: z.string().trim().min(1, "Last name is required").max(60),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address").max(254),
  phoneCountry: z.string().length(2, "Please select a country code"),
  phone: z.string().trim().min(4, "Please enter a valid phone number").max(25),
  birthday: birthdaySchema.optional(),
  consent: z.literal(true, { message: "Please accept the privacy policy to continue" }),
});

export type WalkInInput = z.infer<typeof walkInSchema>;

export const createBookingSchema = z.object({
  partySize: z.number().min(1).max(6),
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
    firstName: z.string().trim().min(1, "First name is required").max(60),
    lastName: z.string().trim().min(1, "Last name is required").max(60),
    email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
    phone: z.string().trim().min(4, "Enter a valid phone number").max(25),
    occasion: z.string().trim().max(60).optional(),
    specialRequests: z.string().trim().max(500).optional(),
  }),
  sendConfirmation: z.boolean().default(true),
});
