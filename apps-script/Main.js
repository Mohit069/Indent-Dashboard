/**
 * Artizia Indent Dashboard — Web App entry point.
 *
 *   GET {exec}?date=2026-07-08   -> the responses whose date is that day
 *   GET {exec}                   -> today (configured timezone)
 *
 * NO CACHING. Every request reads the spreadsheet live, so a new form response,
 * an edited row, or a deleted row shows up on the very next refresh. The sheet is
 * the database; this is a window onto it, not a copy of it.
 *
 * ---------------------------------------------------------------------------
 * CORS — read before changing anything here.
 *
 * Apps Script cannot set response headers, so a cross-origin GET only works as a
 * "simple request": the browser must send no custom headers and must follow the
 * 302 to googleusercontent.com. Add an Authorization or Content-Type header and
 * the browser sends a preflight OPTIONS that Apps Script cannot answer — every
 * request then fails with an opaque CORS error that looks like a server outage.
 * ---------------------------------------------------------------------------
 */

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var dateKey = params.date ? String(params.date).trim() : todayKey();

    if (!isValidDateKey(dateKey)) {
      return respond({
        ok: false,
        apiVersion: CONFIG.API_VERSION,
        error: { code: 'INVALID_DATE', message: 'Date must be yyyy-MM-dd. Received: "' + dateKey + '".' }
      });
    }

    var spreadsheet = openSpreadsheet();
    var result = readResponses(spreadsheet, dateKey);

    return respond({
      ok: true,
      apiVersion: CONFIG.API_VERSION,
      date: dateKey,
      isToday: dateKey === todayKey(),
      generatedAt: new Date().toISOString(),
      sourceUpdatedAt: getSourceUpdatedAt(),
      timezone: CONFIG.TIMEZONE,
      sheetName: result.sheetName,
      found: result.found,
      dateColumnFound: result.dateColumnFound,
      dateHeader: result.dateHeader,
      columns: result.columns,
      rows: result.rows,
      totalRows: result.rows.length,
      // Every day that actually has responses, ascending. Powers the "Recent
      // Dates" shortcuts and the calendar's has-data markers. Derived from the
      // date column only — no cell value is interpreted.
      availableDates: result.availableDates,
      skipped: result.skipped
    });
  } catch (err) {
    // The top-level boundary. Whatever fails below, the client gets a well-formed
    // JSON envelope it can show as an error — never an Apps Script HTML error
    // page, which would blow up JSON.parse() and white-screen the app.
    return respond({
      ok: false,
      apiVersion: CONFIG.API_VERSION,
      error: { code: 'INTERNAL_ERROR', message: String(err && err.message ? err.message : err) }
    });
  }
}

/** JSON out. ContentService, not HtmlService — the latter would wrap this in a document. */
function respond(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Run this once from the editor before deploying. It triggers the OAuth prompt
 * and prints exactly what the browser will receive — so a wrong SPREADSHEET_ID, a
 * missing tab, or a renamed date column surfaces here in ten seconds, rather than
 * as an opaque CORS error in the frontend that tells you nothing.
 */
function selfTest() {
  var spreadsheet = openSpreadsheet();
  var dateKey = todayKey();
  var result = readResponses(spreadsheet, dateKey);

  Logger.log('sheet: %s (found=%s)', result.sheetName, result.found);
  Logger.log('date column "%s" found: %s', result.dateHeader, result.dateColumnFound);
  Logger.log('columns: %s', result.columns.join(' | '));
  Logger.log('rows for %s: %s', dateKey, result.rows.length);
  Logger.log('days with data: %s', result.availableDates.join(', '));
  Logger.log('skipped: %s blank, %s invalid', result.skipped.blank, result.skipped.invalid);
}
