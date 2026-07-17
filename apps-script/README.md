# Artizia Indent Dashboard — Apps Script API

A read-only window onto the Google Form response sheet. The sheet is the database.

The API has **no column schema**. It reads the response sheet's header row and
returns every column, in the sheet's order, with the sheet's own header text. It
computes nothing about the data, renames nothing, hides nothing, and caches nothing.

Consequence: **rename a question, add a question, reorder or delete one in the
form, and the dashboard follows — no code change, no redeploy.**

## Files

| File | Role |
|---|---|
| `Config.js` | Spreadsheet id, tab, timezone, and the date column to filter on. The only three assumptions the API makes, all here. |
| `Utils.js` | Date parsing — the one and only interpretation in the whole API. |
| `SheetReader.js` | The only file that touches `SpreadsheetApp`. |
| `Main.js` | `doGet` — routing, JSON envelope, top-level error boundary. |

## Setup

1. [script.google.com](https://script.google.com) → **New project**.
2. Paste in the four `.js` files. Add `appsscript.json` via **Project Settings →
   “Show appsscript.json manifest file in editor”**.
3. Set `SPREADSHEET_ID` in `Config.js` — the long id between `/d/` and `/edit` in
   the sheet URL. (Pre-filled with this project's sheet.)
4. Confirm the config for your form:
   - `DATE_HEADER` — the column the calendar filters on. Default `'Date'` (the
     requester-entered field). Set to `'Timestamp'` to filter by submission time.
   - `DATE_ORDER` — `'MDY'` for US `7/16/2026`, `'DMY'` for `16/7/2026`.
   - `SHEET_NAME` — leave empty to auto-use the first tab (the responses).
5. **Run `selfTest()` from the editor.** Approve the OAuth prompt and read the
   log: it prints the resolved tab, whether the date column was found, the exact
   column headers, the row count, and which days have data. A wrong id or a
   renamed column surfaces here in ten seconds, instead of as an opaque CORS error
   in the browser.
6. **Deploy → New deployment → Web app** · Execute as **Me** · Access **Anyone**.
   Copy the `/exec` URL — it goes in the frontend's `VITE_API_BASE_URL`.

## Redeploying — the one thing that will break this

**Manage deployments → edit the existing deployment (✏️) → Version: New version → Deploy.**

Do *not* create a *new* deployment: that mints a new `/exec` URL and silently
orphans the frontend, which keeps calling the old URL. It is the most common way
Apps Script projects break.

## Endpoint

```
GET {exec}                    # today, configured timezone
GET {exec}?date=2026-07-08    # responses whose Date is that day
```

```jsonc
{
  "ok": true,
  "apiVersion": 1,
  "date": "2026-07-08",
  "isToday": false,
  "generatedAt": "2026-07-09T04:45:12.667Z",
  "sourceUpdatedAt": "2026-07-09T04:44:00.000Z",
  "timezone": "Asia/Kolkata",
  "sheetName": "Form Responses 1",
  "found": true,
  "dateColumnFound": true,
  "dateHeader": "Date",
  "columns": ["Timestamp", "Date", "Requester Name", "Department Name",
              "Indent No", "Description of ITEM", "UOM", "Balance QTY",
              "Required Area", "Requirement Level", "Expected Date"],
  "rows": [
    ["7/9/2026 10:15:46", "7/8/2026", "Mohit Singh", "Technical", "009",
     "an ai tool", "02", "02", "02", "Level 1 (within 1 week)", "7/16/2026"]
  ],
  "totalRows": 1,
  "availableDates": ["2026-07-06", "2026-07-07", "2026-07-08"],
  "skipped": { "blank": 0, "invalid": 0 }
}
```

**Rows are arrays, not objects.** An array cannot reorder itself, drop a column,
or collide when two questions share a title — so the sheet's column order is
preserved structurally, not by convention.

**Blank cells are `null`.** The UI renders them as `-`. Sending `"-"` would turn a
blank into a value; `null` keeps a blank a blank.

**`availableDates`** is every day that actually has responses. It powers the
"Recent Dates" shortcuts and the calendar's has-data dots. It is the only thing
derived from the data, and it is derived from the date column alone — no cell
value is ever interpreted, classified, or summed.

## No caching

Every request reads the spreadsheet live. Add a response, edit a value, delete a
row — it appears on the next refresh, with no stale copy in the way.

## CORS — do not add request headers

Apps Script cannot set response headers, so the browser's GET works only as a
"simple request". Any custom header (`Authorization`, `Content-Type`, anything)
triggers a preflight `OPTIONS` that Apps Script cannot answer, and every request
then fails with an opaque CORS error that looks exactly like a server outage.
