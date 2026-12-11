// lib/birthday.ts — birthday (day + month, no year) helpers shared by client and server.
import { z } from "zod";

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Days in a month, ignoring the year: February allows 29 so leap-day birthdays are accepted. */
export const daysInMonth = (month: number) => [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 31;

export const birthdaySchema = z
  .object({ month: z.number().int().min(1).max(12), day: z.number().int().min(1).max(31) })
  .refine((b) => b.day <= daysInMonth(b.month), { message: "Please enter a valid birthday" });

export type Birthday = z.infer<typeof birthdaySchema>;

/** Build the API payload from the form's two select values; undefined unless both are set. */
export const toBirthday = (month: string, day: string): Birthday | undefined =>
  month && day ? { month: Number(month), day: Number(day) } : undefined;

export const formatBirthday = (b?: { month?: number; day?: number } | null) =>
  b?.month && b?.day ? `${b.day} ${MONTHS[b.month - 1]}` : "";
