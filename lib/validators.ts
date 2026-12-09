// lib/validators.ts
import { z } from "zod";

export const guestDetailsSchema = z.object({
  title: z.string().optional(),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(10, "Please enter a valid phone number"),
  occasion: z.string().optional(),
  occasionOther: z.string().optional(),
  birthday: z.object({
    month: z.number().min(1).max(12),
    day: z.number().min(1).max(31)
  }).optional(),
  dietary: z.array(z.string()).optional(),
  specialRequests: z.string().max(500, "Special requests cannot exceed 500 characters").optional(),
});

export const createBookingSchema = z.object({
  partySize: z.number().min(1).max(6),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Invalid time format (HH:mm)"),
  guest: guestDetailsSchema,
});