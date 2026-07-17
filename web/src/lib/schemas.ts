import { z } from 'zod';

/**
 * The trust boundary.
 *
 * TypeScript types are erased at runtime, so `as DayResponse` would be a promise
 * rather than a guarantee. This data comes from a Google Form's sheet via an Apps
 * Script that can be redeployed independently of this build, so it is validated,
 * not asserted. Every type below is inferred from these schemas, so validation and
 * types can never drift apart.
 */

/**
 * A cell is the sheet's own display text — exactly the characters shown in the
 * cell, formatting and all. `null` is a blank; the UI renders it as "-".
 */
export const CellSchema = z.union([z.string(), z.null()]);

/**
 * Rows the sheet holds but the app cannot place on any day.
 *
 * `blank`   — the date cell is empty.
 * `invalid` — the date cell contains something that isn't a date.
 *
 * These are counts for the whole sheet, not for the selected date: a row with no
 * date isn't missing from *this* day, it is missing from *every* day. So the
 * warning persists until someone fixes the sheet, which is the point of it.
 */
export const SkippedSchema = z.object({
  blank: z.number(),
  invalid: z.number(),
});

/**
 * The one response document, for one date.
 *
 * `rows` are arrays, not objects, deliberately — an array cannot reorder itself,
 * cannot drop a column, and cannot collide when two questions share a title. The
 * sheet's column order is preserved structurally rather than by convention.
 */
export const DayResponseSchema = z.object({
  ok: z.literal(true),
  apiVersion: z.number(),
  date: z.string(),
  isToday: z.boolean(),
  generatedAt: z.string(),
  sourceUpdatedAt: z.string().nullable(),
  timezone: z.string(),

  /** The resolved response tab's name — shown in the table header. */
  sheetName: z.string(),
  /** False when no readable response tab exists at all. */
  found: z.boolean(),
  /** False when the configured date column isn't in the sheet (then all rows are mirrored). */
  dateColumnFound: z.boolean(),
  /** The header text of the date column the API filtered on. */
  dateHeader: z.string(),

  columns: z.array(z.string()),
  rows: z.array(z.array(CellSchema)),
  totalRows: z.number(),

  /** Every day that actually has responses, ascending. Powers Recent Dates + calendar dots. */
  availableDates: z.array(z.string()),

  skipped: SkippedSchema,
});

/** The API's error envelope — same shape either way, so the client parses one thing. */
export const ApiErrorSchema = z.object({
  ok: z.literal(false),
  error: z.object({ code: z.string(), message: z.string() }),
});

export type Cell = z.infer<typeof CellSchema>;
export type Skipped = z.infer<typeof SkippedSchema>;
export type DayResponse = z.infer<typeof DayResponseSchema>;

export const SUPPORTED_API_VERSION = 1;
