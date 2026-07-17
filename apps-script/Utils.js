/**
 * Date handling.
 *
 * Cell values are never touched — SheetReader passes the sheet's own display text
 * straight through to the client. The only interpretation anywhere in this API is
 * right here: working out which calendar day a date cell belongs to, so rows can
 * be filtered and the set of days-with-data can be listed. It decides nothing
 * about what a row means.
 */

/**
 * The date key ("yyyy-MM-dd") for a cell, used only to decide which day a row
 * belongs to. This never alters what is displayed — the date column is still
 * returned to the UI exactly as the sheet formatted it.
 *
 * A real date value (Google Forms timestamps always are; a Date field usually
 * is) is unambiguous and read directly. Only a TEXT date is ambiguous, and it is
 * ordered by CONFIG.DATE_ORDER — because handing "7/8/2026" to a naive parser
 * silently files it under the wrong day depending on locale.
 */
function toDateKey(value) {
  if (value === null || value === undefined) return null;

  if (value instanceof Date) {
    if (isNaN(value.getTime())) return null;
    return Utilities.formatDate(value, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  }

  // A number that isn't a Date is not a date we can trust (a stray "0", a serial
  // no.) — treat it as unreadable rather than guessing.
  if (typeof value === 'number') return null;

  var text = String(value).trim();
  if (text === '') return null;

  // ISO first: "2026-07-08" or "2026-07-08T..." is unambiguous regardless of order.
  var iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[1] + '-' + iso[2] + '-' + iso[3];

  // Numeric d/m/y in some order, with / - or . separators.
  var parts = text.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (parts) {
    var a = parseInt(parts[1], 10);
    var b = parseInt(parts[2], 10);
    var year = parseInt(parts[3], 10);
    if (year < 100) year += 2000;

    var month, day;
    if (CONFIG.DATE_ORDER === 'DMY') {
      day = a; month = b;
    } else {
      month = a; day = b;
    }

    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return pad4(year) + '-' + pad2(month) + '-' + pad2(day);
  }

  return null;
}

function pad2(n) { return (n < 10 ? '0' : '') + n; }
function pad4(n) { return ('0000' + n).slice(-4); }

/** Today, in the configured timezone. */
function todayKey() {
  return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
}

/** True only for a real "yyyy-MM-dd" that names an existing calendar day. */
function isValidDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  var parts = String(value).split('-');
  var year = +parts[0], month = +parts[1], day = +parts[2];
  var date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
         date.getUTCMonth() === month - 1 &&
         date.getUTCDate() === day;
}

/** Loose comparison for finding a column by header: "date", "Date ", "DATE" all match. */
function normalise(value) {
  return String(value == null ? '' : value).toLowerCase().replace(/[^a-z0-9]/g, '');
}
