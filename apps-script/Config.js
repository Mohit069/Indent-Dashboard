/**
 * Artizia Indent Dashboard — configuration.
 *
 * The Google Sheet behind a Google Form is the single source of truth. This API
 * has no column schema, does not know what any column means, and computes
 * nothing about the data. It reads the response sheet's header row and returns
 * every column, in the sheet's own order, with the sheet's own header text.
 *
 * The point of building it this way: a form owner can rename a question, add a
 * question, reorder questions, or delete one, and the dashboard follows — no code
 * change, no redeploy. The sheet is the contract; this is a window onto it.
 *
 * There are exactly THREE things this API is allowed to assume about the sheet,
 * all of them below and all of them changeable here without touching any other
 * file:
 *   1. which tab holds the responses  (SHEET_NAME, or auto-detect)
 *   2. which column carries the date to filter on  (DATE_HEADER)
 *   3. how ambiguous text dates are ordered  (DATE_ORDER)
 */

var CONFIG = {
  // The id between /d/ and /edit in the spreadsheet URL.
  SPREADSHEET_ID: '1dms_CN298ElnIDUX15xZJx8c6Fno2gQcSJmZ8d8DoJo',

  API_VERSION: 1,

  /*
   * The response tab.
   *
   * Google Forms names it "Form Responses 1" (localised, and the number climbs if
   * the form is relinked). Rather than hardcode that fragile name, leave this
   * empty and the reader uses the first visible sheet — which for a form-backed
   * spreadsheet is the responses. Set it explicitly only if you keep other tabs
   * before the responses.
   */
  SHEET_NAME: '',

  // Date matching happens in this zone, so a response that lands at 11pm belongs
  // to that day and not to UTC's next one.
  TIMEZONE: 'Asia/Kolkata',

  /*
   * The header text of the column the calendar filters on.
   *
   * This form has two date columns: the form's own "Timestamp" (when it was
   * submitted) and a "Date" field the requester fills in. We filter on "Date" —
   * the indent's business date — by configuration, not by code. Point this at
   * "Timestamp" instead and the whole app filters by submission time, with no
   * other change anywhere.
   *
   * Matching is loose (case- and punctuation-insensitive), so "Date", "date ",
   * and "DATE" all resolve to the same column.
   */
  DATE_HEADER: 'Date',

  /*
   * How to read an ambiguous TEXT date like "7/8/2026".
   *
   *   'MDY' — month first (7 = July, 8 = the 8th). US locale, and what this
   *           sheet uses: the value "7/16/2026" only parses as month-first.
   *   'DMY' — day first (7 = the 7th, 8 = August). The India/UK convention.
   *
   * This only matters when a date cell is stored as text. When it is a real date
   * value — which the form's Timestamp always is, and a Date field usually is —
   * the underlying value is unambiguous and this setting is not consulted.
   */
  DATE_ORDER: 'MDY',

  /*
   * Rows whose date cell cannot be read are checked for content before being
   * reported, so blank spacer rows never raise a false warning. That check costs
   * one read per candidate row. If a sheet somehow has more than this many, stop
   * inspecting and report the raw count — a warning is never worth a slow load.
   */
  MAX_SKIPPED_ROWS_TO_INSPECT: 100
};
