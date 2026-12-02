/**
 * schemas.js - zod validation rules shared by forms and backup import.
 * The same rules are enforced again in Postgres (see supabase/migrations).
 */
import { z } from 'zod';

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MIN_DATE = '2020-01-01';

/** @returns {string} the date as YYYY-MM-DD in local time */
export function todayString(d = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a valid date')
  .refine((s) => s <= todayString(), 'Visit date cannot be in the future')
  .refine((s) => s >= MIN_DATE, 'Visit date is too far in the past');

/** Check-in form rules (syntax + simple semantics). Duplicate checks live in useCheckIns. */
export const checkInSchema = z.object({
  destinationId: z.string().min(1, 'Choose a place'),
  visitDate: dateString,
  rating: z
    .number({ error: 'Pick 1-5 stars' })
    .int('Pick 1-5 stars')
    .min(1, 'Pick 1-5 stars')
    .max(5, 'Pick 1-5 stars'),
  notes: z.string().trim().max(500, 'Keep notes under 500 characters').default(''),
});

/** Validates a photo File/Blob. Returns an error string or null. */
export function validatePhoto(file) {
  if (!file) return null;
  if (!PHOTO_TYPES.includes(file.type)) return 'Use a JPEG, PNG or WebP photo';
  if (file.size > MAX_PHOTO_BYTES) return 'Photo must be 2 MB or smaller';
  return null;
}

export const suggestionSchema = z.object({
  name: z.string().trim().min(3, 'Name needs at least 3 letters').max(80, 'Name is too long'),
  category: z.enum(['park', 'museum', 'library', 'historic_site', 'trail', 'attraction']),
  address: z.string().trim().min(5, 'Enter an address or cross streets').max(120, 'Address is too long'),
  reason: z.string().trim().min(10, 'Tell us why in at least 10 characters').max(300, 'Keep it under 300 characters'),
});

export const displayNameSchema = z.string().trim().min(2, 'At least 2 characters').max(30, 'At most 30 characters');

/** Report builder configuration; the end date must not be before the start date. */
export const reportConfigSchema = z
  .object({
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a start date'),
    end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick an end date'),
    categories: z.array(z.string()),
    sections: z.array(z.string()).min(1, 'Choose at least one section'),
    sort: z.enum(['date-desc', 'date-asc', 'rating-desc', 'name']).default('date-desc'),
  })
  .refine((c) => c.end >= c.start, { message: 'End date must be on or after the start date', path: ['end'] });

/** Backup file format used by Settings -> Export / Import. */
export const backupSchema = z.object({
  app: z.literal('adventure-passport'),
  version: z.literal(1),
  checkIns: z.array(
    z.object({
      id: z.string().uuid(),
      destinationId: z.string(),
      visitDate: dateString,
      rating: z.number().int().min(1).max(5),
      notes: z.string().max(500).default(''),
    }),
  ),
});
