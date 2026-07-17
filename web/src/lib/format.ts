import type { Cell } from './schemas';

/** Blank placeholder. One definition, used for every empty cell. */
export const BLANK = '-';

/**
 * Render a cell.
 *
 * The value arrives as the sheet's own display text and is passed through
 * untouched — not reformatted, not rounded, not trimmed. The only substitution
 * anywhere is a blank cell, which becomes "-".
 */
export function formatCell(value: Cell | undefined): string {
  if (value === null || value === undefined || value === '') return BLANK;
  return value;
}

export function isBlank(value: Cell | undefined): boolean {
  return value === null || value === undefined || value === '';
}

/**
 * Should this cell be right-aligned?
 *
 * Purely typographic — a column of figures that doesn't line up is hard to read.
 * It looks at the cell's shape ("1,240", "12.50", "-5", "₹1,200"), never at what
 * the column means, and it never changes the text: the cell still renders exactly
 * as the sheet shows it. Anything with letters in it ("02 nos", "Level 1") stays
 * left.
 */
export function looksNumeric(value: Cell | undefined): boolean {
  if (value === null || value === undefined || value === '') return false;
  return /^[₹$€£]?\s*[+-]?[\d,]+(\.\d+)?%?$/.test(value.trim());
}

/** "Wed, 8 Jul 2026" — for the date picker label only. Never applied to sheet data. */
export function formatDateLong(dateKey: string): string {
  const date = parseDateKey(dateKey);
  if (!date) return dateKey;
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Parse yyyy-MM-dd as a LOCAL date.
 *
 * `new Date('2026-07-10')` parses as UTC midnight, which renders as the 9th in any
 * timezone behind UTC. Building it from parts keeps the calendar on the intended
 * day.
 */
export function parseDateKey(dateKey: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function toDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

/**
 * The most recent `count` days that actually contain responses, oldest first.
 *
 * Requirement #7: the shortcuts show "the last three dates that actually contain
 * responses", not the last three calendar days. So this is derived from the API's
 * availableDates (already sorted ascending), never from the clock — a day nobody
 * submitted on is skipped, and the set rolls forward on its own as new responses
 * arrive, with nothing to store or migrate.
 */
export function recentDatesFrom(availableDates: string[], count = 3): string[] {
  return availableDates.slice(-count);
}

/** "08 Jul" — the chip label. Zero-padded day, as specified. */
export function formatChipDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  if (!date) return dateKey;

  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleDateString('en-IN', { month: 'short' });

  return `${day} ${month}`;
}

/** "09:42" */
export function formatClock(iso: string | null): string {
  if (!iso) return BLANK;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return BLANK;
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
}
