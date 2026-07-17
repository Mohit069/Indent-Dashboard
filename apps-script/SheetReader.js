/**
 * The only file that talks to SpreadsheetApp.
 *
 * Reads the form-response sheet and returns its header row plus the rows matching
 * one date — verbatim. Every column the sheet has, in the sheet's order, under
 * the sheet's own header text. Nothing is added, renamed, hidden, reordered, or
 * computed. The one thing derived is a list of which days actually contain
 * responses, which the "Recent Dates" shortcuts need and cannot get any other way.
 */

function openSpreadsheet() {
  return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
}

/**
 * Resolve the response tab.
 *
 * When SHEET_NAME is set we honour it; otherwise we use the first visible sheet.
 * For a form-backed spreadsheet the responses are the first tab, so auto-detect
 * means the form can be renamed ("Form Responses 1" → "Form Responses 2") without
 * anyone touching this config — the whole point of a dynamic mirror.
 */
function resolveSheet(spreadsheet) {
  if (CONFIG.SHEET_NAME && String(CONFIG.SHEET_NAME).trim() !== '') {
    return spreadsheet.getSheetByName(CONFIG.SHEET_NAME);
  }
  var sheets = spreadsheet.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (!sheets[i].isSheetHidden()) return sheets[i];
  }
  return sheets.length ? sheets[0] : null;
}

/**
 * The whole response set for one date.
 *
 * Returns:
 *   {
 *     found, sheetName, dateColumnFound, dateHeader,
 *     columns: [..headers], rows: [[..cells]],
 *     availableDates: [..'yyyy-MM-dd'], skipped: { blank, invalid }
 *   }
 */
function readResponses(spreadsheet, dateKey) {
  var sheet = resolveSheet(spreadsheet);

  // `found` matters. Without it, a spreadsheet with no readable tab would look
  // exactly like a form nobody has answered — silence is the worst way to fail.
  if (!sheet) {
    return emptyResult('', false);
  }

  var sheetName = sheet.getName();
  var lastRow = sheet.getLastRow();
  var lastColumn = sheet.getLastColumn();

  // Header only, or nothing at all.
  if (lastRow < 2 || lastColumn < 1) {
    return {
      found: true, sheetName: sheetName, dateColumnFound: false,
      dateHeader: CONFIG.DATE_HEADER, columns: readHeader(sheet, lastColumn),
      rows: [], availableDates: [], skipped: { blank: 0, invalid: 0 }
    };
  }

  /*
   * getDisplayValues(), not getValues(), for everything the user sees.
   *
   * getValues() returns each cell's UNDERLYING value: "1,240" comes back as 1240,
   * "7/8/2026" as a Date object, "02" as the number 2 (losing the leading zero
   * that makes it a UOM code). getDisplayValues() returns exactly the characters
   * shown in the cell — every number, date and text format as configured. It is
   * the only way "same values, same text" is literally true, and it means this
   * API does no type coercion on displayed data at all.
   */
  var header = readHeader(sheet, lastColumn);
  var columns = header.columns;
  var columnCount = header.columnCount;

  if (columnCount === 0) {
    return {
      found: true, sheetName: sheetName, dateColumnFound: false,
      dateHeader: CONFIG.DATE_HEADER, columns: [], rows: [],
      availableDates: [], skipped: { blank: 0, invalid: 0 }
    };
  }

  var dataRowCount = lastRow - 1;

  // Locate the date column. It is the ONE column whose meaning this API knows, and
  // only so rows can be filtered by day. It is still returned and displayed like
  // every other column.
  var dateIndex = findColumnIndex(columns, columnCount, CONFIG.DATE_HEADER);

  // No date column (renamed, or a sheet that simply has none). We cannot filter,
  // so we mirror EVERYTHING and tell the UI why — a mirror that shows nothing is
  // worse than one that shows all of it with a note.
  if (dateIndex === -1) {
    var allBlock = sheet.getRange(2, 1, dataRowCount, columnCount).getDisplayValues();
    return {
      found: true, sheetName: sheetName, dateColumnFound: false,
      dateHeader: CONFIG.DATE_HEADER, columns: columns,
      rows: toRows(allBlock, columnCount), availableDates: [],
      skipped: { blank: 0, invalid: 0 }
    };
  }

  /*
   * Read ONLY the date column's underlying values in one batch. Raw getValues()
   * here on purpose: filtering needs real Date objects and unambiguous keys, not
   * formatted text. This array never reaches the UI.
   *
   * Google Form rows are appended in submission order, so a requester-entered
   * Date is NOT sorted. We therefore scan the whole column (cheap — one column),
   * collect the days that have data, and find every row that matches the selected
   * day, rather than assuming a sorted range.
   */
  var dateValues = sheet.getRange(2, dateIndex + 1, dataRowCount, 1).getValues();

  var availableSet = {};
  var matchIndexes = [];

  // Rows whose date cell cannot be read belong to NO day, so they are invisible in
  // the app while sitting right there in the sheet — a silent data loss. Counted
  // and reported. `blank` = the cell is empty (someone skipped it); `invalid` =
  // it holds something that isn't a date. These are whole-sheet counts, because a
  // dateless row is missing from EVERY day, so the warning persists until fixed.
  var blankCandidates = [];
  var invalidCandidates = [];

  for (var r = 0; r < dataRowCount; r++) {
    var raw = dateValues[r][0];
    var key = toDateKey(raw);

    if (key === null) {
      var isEmptyCell = raw === null || raw === undefined || String(raw).trim() === '';
      if (isEmptyCell) blankCandidates.push(r);
      else invalidCandidates.push(r);
      continue;
    }

    availableSet[key] = true;
    if (key === dateKey) matchIndexes.push(r);
  }

  var availableDates = Object.keys(availableSet).sort(); // 'yyyy-MM-dd' sorts chronologically as text

  var skipped = {
    blank: countRowsWithContent(sheet, blankCandidates, columnCount),
    invalid: countRowsWithContent(sheet, invalidCandidates, columnCount)
  };

  if (matchIndexes.length === 0) {
    return {
      found: true, sheetName: sheetName, dateColumnFound: true,
      dateHeader: CONFIG.DATE_HEADER, columns: columns, rows: [],
      availableDates: availableDates, skipped: skipped
    };
  }

  /*
   * Read one contiguous block spanning the first to the last match, then keep only
   * the rows that actually matched. One batched getDisplayValues() call — never a
   * getValue() per row. The block can be large if matching rows are far apart, but
   * it is still a single read, and an indent form's volume never approaches the
   * point where that matters.
   */
  var firstMatch = matchIndexes[0];
  var lastMatch = matchIndexes[matchIndexes.length - 1];
  var spanStart = firstMatch + 2;               // +1 for header, +1 for 1-indexing
  var spanLength = lastMatch - firstMatch + 1;
  var block = sheet.getRange(spanStart, 1, spanLength, columnCount).getDisplayValues();

  var matchSet = {};
  for (var m = 0; m < matchIndexes.length; m++) matchSet[matchIndexes[m]] = true;

  var rows = [];
  for (var b = 0; b < block.length; b++) {
    // Block row b maps to data row (firstMatch + b). Keep it only if it matched —
    // the span may contain other days' rows, since the Date field isn't sorted.
    if (!matchSet[firstMatch + b]) continue;
    rows.push(cellsFrom(block[b], columnCount));
  }

  return {
    found: true, sheetName: sheetName, dateColumnFound: true,
    dateHeader: CONFIG.DATE_HEADER, columns: columns, rows: rows,
    availableDates: availableDates, skipped: skipped
  };
}

/* ── helpers ─────────────────────────────────────────────────────────────── */

/** The header row as display text, with Sheets' trailing empty grid columns dropped. */
function readHeader(sheet, lastColumn) {
  if (lastColumn < 1) return { columns: [], columnCount: 0 };

  var headerRow = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0];

  // Trailing empty header cells are grid padding (a form sheet often carries a few
  // blank columns to the right), not real questions.
  var columnCount = lastColumn;
  while (columnCount > 0 && String(headerRow[columnCount - 1]).trim() === '') {
    columnCount--;
  }

  var columns = [];
  for (var c = 0; c < columnCount; c++) columns.push(String(headerRow[c]));
  return { columns: columns, columnCount: columnCount };
}

/** Index of the column whose header matches `wanted` (loosely), or -1. */
function findColumnIndex(columns, columnCount, wanted) {
  var target = normalise(wanted);
  for (var h = 0; h < columnCount; h++) {
    if (normalise(columns[h]) === target) return h;
  }
  return -1;
}

/** A raw display block -> rows of cells, blanks as null. */
function toRows(block, columnCount) {
  var rows = [];
  for (var b = 0; b < block.length; b++) rows.push(cellsFrom(block[b], columnCount));
  return rows;
}

/**
 * One display row -> a fixed-width array of cells. A blank cell becomes null; the
 * UI renders null as "-". Sending "-" from the API would make a blank
 * indistinguishable from a cell literally containing a hyphen.
 */
function cellsFrom(displayRow, columnCount) {
  var row = [];
  for (var i = 0; i < columnCount; i++) {
    var text = displayRow[i];
    row.push(text === '' ? null : text);
  }
  return row;
}

function emptyResult(sheetName, found) {
  return {
    found: found, sheetName: sheetName, dateColumnFound: false,
    dateHeader: CONFIG.DATE_HEADER, columns: [], rows: [],
    availableDates: [], skipped: { blank: 0, invalid: 0 }
  };
}

/**
 * How many of these rows actually contain something?
 *
 * A row with no date AND no content is a spacer, not lost data, and not worth
 * warning about. Only rows that hold real content but cannot be filed under a date
 * are counted. Read individually because there should be very few; if there are
 * somehow hundreds, stop and report the raw count rather than slow the dashboard.
 */
function countRowsWithContent(sheet, rowIndexes, columnCount) {
  if (rowIndexes.length === 0) return 0;
  if (rowIndexes.length > CONFIG.MAX_SKIPPED_ROWS_TO_INSPECT) return rowIndexes.length;

  var count = 0;
  for (var i = 0; i < rowIndexes.length; i++) {
    var sheetRow = rowIndexes[i] + 2; // +1 for header, +1 for 1-indexing
    var values = sheet.getRange(sheetRow, 1, 1, columnCount).getDisplayValues()[0];
    for (var c = 0; c < columnCount; c++) {
      if (String(values[c]).trim() !== '') { count++; break; }
    }
  }
  return count;
}

/** When the spreadsheet file was last edited — shown in the header. */
function getSourceUpdatedAt() {
  try {
    return DriveApp.getFileById(CONFIG.SPREADSHEET_ID).getLastUpdated().toISOString();
  } catch (err) {
    return null;
  }
}
