# Artizia Indent Dashboard — frontend

React + Vite + TypeScript + Tailwind + Radix + Framer Motion + TanStack Query.

A read-only view of the Google Form response sheet. Pick a date; every response
for that date is fetched live and rendered as a table. The design is the only
thing that differs from the sheet.

## Run

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check + bundle -> dist/
npm run preview   # serve the production build locally
```

`.env` (copy from `.env.example`):

```
VITE_API_BASE_URL=https://script.google.com/macros/s/…/exec
```

Restart the dev server after editing `.env` — Vite reads it at startup.

## Deploy (Vercel)

Root directory `web`, framework **Vite**, build `npm run build`, output `dist`.
Set `VITE_API_BASE_URL` as a project environment variable. Full walkthrough in
[../docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md).

## Layout

```
src/
├── lib/
│   ├── api.ts        # the ONLY fetch() in the app. Do not add headers — see below
│   ├── schemas.ts    # Zod. The trust boundary, and the source of every type
│   ├── format.ts     # formatCell — the ONLY place a blank becomes "-"
│   └── utils.ts      # cn()
├── hooks/
│   └── useResponses.ts   # TanStack Query: no cache, 30s poll on today
├── components/
│   ├── Header.tsx        # title, live pill, manual refresh
│   ├── DateBar.tsx       # calendar + Recent Dates shortcuts + has-data dots
│   ├── ResponsesTable.tsx# the sheet, rendered verbatim
│   ├── states.tsx        # skeleton / skipped-rows notice / error
│   └── ui/               # button, popover, calendar, skeleton
└── App.tsx
```

## Nothing is cached, anywhere

- `staleTime: 0`, `gcTime: 0` — no in-memory reuse between date changes.
- Nothing is written to `localStorage`. Nothing survives a reload.
- Each request carries a cache-busting parameter and `cache: 'no-store'`, because
  Google's edge and the browser will otherwise serve a cached `200` for an
  identical URL — showing data the sheet no longer contains.
- Today polls every 30 seconds; past dates are fetched fresh on selection.

Add a response, edit a value, or delete a row in the sheet, and it appears on the
next refresh. There is no copy of the data anywhere for it to fight with.

## Nothing is interpreted

The table renders whatever columns the API sends, in the order it sends them,
under the sheet's own headers. There is no column schema in this codebase — add a
question in the form and it appears here with no code change. Blank cells render
as `-`. Values are passed through untouched (numbers are right-aligned purely for
readability, never reformatted).

## Do not add headers to the API request

Apps Script cannot set response headers, so the cross-origin GET works only as a
"simple request". Any custom header triggers a preflight `OPTIONS` that Apps
Script cannot answer, and every request fails with an opaque CORS error that looks
exactly like a server outage. See the comment block in `lib/api.ts`.
