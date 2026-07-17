# Artizia Indent Dashboard

A live, read-only **mirror** of a Google Form's response sheet. Pick a date; every
response whose date is that day is fetched fresh from the sheet and rendered as a
table — same columns, same order, same values, same row order. The only thing
that differs from the spreadsheet is that it is beautiful.

The source form collects **material indent requests** (requester, department,
indent no, item, UOM, quantity, requirement level, expected date, …). But nothing
in the code knows that: the sheet is the contract, and the app renders whatever
columns it has.

```
┌─────────────────────────┐   append/edit/delete    ┌──────────────────────────┐
│  Google Form            │ ───────────────────────► │  Google Sheet            │
│  (people submit)        │                          │  (the database)          │
└─────────────────────────┘                          └────────────┬─────────────┘
                                                                   │ SpreadsheetApp (read-only)
                                                                   ▼
                                                    ┌──────────────────────────┐
                                                    │  Apps Script Web App     │
                                                    │  doGet → JSON, no cache  │
                                                    └────────────┬─────────────┘
                                                                 │ HTTPS GET (simple request)
                                                                 ▼
                                                    ┌──────────────────────────┐
                                                    │  React SPA (Vite/TS)     │
                                                    │  Zod-validated · 30s poll│
                                                    └────────────┬─────────────┘
                                                                 │ static build
                                                                 ▼
                                                          ┌──────────────┐
                                                          │  Vercel CDN  │
                                                          └──────────────┘
```

## What makes it correct

| Requirement | How it's met |
|---|---|
| **Read-only** | `spreadsheets.readonly` scope. Nothing is ever written back. |
| **Live, never cached** | Apps Script reads the sheet on every request; the client sends `cache: no-store` + a cache-buster; TanStack Query runs with `staleTime: 0`, `gcTime: 0`. A new/edited/deleted row shows on the next refresh. |
| **Dynamic columns** | No column schema anywhere. The API returns the header row and rows as arrays; rename/insert/reorder/delete a question and the app follows — no redeploy. |
| **Exact mirror** | `getDisplayValues()` returns the sheet's own formatted text. No coercion, no rounding, no relabelling, no status classification. Blanks render as `-`. |
| **Backend date filter** | The calendar filters on the sheet — the client only sends `?date=yyyy-MM-dd`. |
| **Recent Dates** | The API reports every day that actually has responses; the UI shows the latest three, and they roll forward on their own. |
| **Auto-refresh + manual** | 30-second poll while today is selected, plus a Refresh button. |
| **Graceful errors** | Missing sheet, empty sheet, missing/renamed date column, invalid dates, and API failure each have a defined, non-crashing UI state. |

## Layout

```
apps-script/        The backend — a Google Apps Script Web App
├── Config.js         Spreadsheet id, tab, timezone, date column. The only assumptions.
├── Utils.js          Date parsing — the one interpretation in the whole API.
├── SheetReader.js    The only file that touches SpreadsheetApp.
├── Main.js           doGet — routing, JSON envelope, error boundary.
├── appsscript.json   Manifest (scopes, web app access).
└── README.md         Backend setup & the redeploy gotcha.

web/                The frontend — React + Vite + TypeScript + Tailwind
├── src/
│   ├── lib/          api.ts (the only fetch), schemas.ts (the trust boundary), format.ts
│   ├── hooks/        useResponses.ts (no cache, 30s poll on today)
│   ├── components/   Header, DateBar, ResponsesTable, states, ui/ primitives
│   └── App.tsx
└── README.md         Frontend run & deploy.

docs/
└── DEPLOYMENT.md    Step-by-step: Apps Script, then Vercel.
```

## Quick start

1. **Backend** — deploy `apps-script/` as an Apps Script Web App and copy the
   `/exec` URL. See [apps-script/README.md](apps-script/README.md).
2. **Frontend** — put that URL in `web/.env` as `VITE_API_BASE_URL`, then:
   ```bash
   cd web
   npm install
   npm run dev      # http://localhost:5173
   ```
3. **Deploy the frontend** to Vercel. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Built to grow

The architecture leaves room for **search, filters, export to Excel, charts,
analytics, and multiple dashboards** without a rewrite:

- **One API seam** (`web/src/lib/api.ts`) — new query params (search, filters) and
  new endpoints (export) are added here; nothing downstream changes.
- **One trust boundary** (`web/src/lib/schemas.ts`) — the contract and every type
  live in one place, so a new field is one schema edit.
- **`availableDates`** already gives analytics/charts a spine of which days hold
  data, computed without interpreting a single cell value.
- **Rows as arrays + dynamic columns** — a future sortable/searchable data-grid or
  a CSV export drops in over the same shape.
- **URL-driven view state** — deep links and multiple named dashboards extend the
  existing pattern rather than replacing it.
