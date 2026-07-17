# Deployment

Two artefacts, deployed independently: the **Apps Script Web App** (the backend)
and the **Vercel static site** (the frontend). Do the backend first — the frontend
needs its URL.

---

## Part 1 — Apps Script (the backend)

### 1. Create the project

1. Open [script.google.com](https://script.google.com) → **New project**.
2. Delete the default `Code.gs`.
3. Create four script files and paste in the matching contents from `apps-script/`:
   `Config.gs`, `Utils.gs`, `SheetReader.gs`, `Main.gs`.
   *(The Apps Script editor uses the `.gs` extension; the files are named `.js`
   in the repo so editors/linters treat them as JavaScript. The contents are
   identical — paste them in as-is.)*
4. **Project Settings** (⚙️) → tick **“Show `appsscript.json` manifest file in
   editor”**. Then open `appsscript.json` in the editor and paste in the repo's
   `apps-script/appsscript.json`.

### 2. Configure

In `Config.gs`:

| Setting | This form | Notes |
|---|---|---|
| `SPREADSHEET_ID` | `1dms_CN298ElnIDUX15xZJx8c6Fno2gQcSJmZ8d8DoJo` | The id between `/d/` and `/edit` in the sheet URL. |
| `SHEET_NAME` | `''` (empty) | Empty = auto-use the first tab (the responses). Set only if you keep other tabs first. |
| `DATE_HEADER` | `'Date'` | The column the calendar filters on. Use `'Timestamp'` to filter by submission time instead. |
| `DATE_ORDER` | `'MDY'` | This sheet shows US `7/16/2026`. Use `'DMY'` for `16/7/2026`. |
| `TIMEZONE` | `'Asia/Kolkata'` | Which day an 11pm entry belongs to. |

### 3. Verify before deploying

Select `selfTest` in the function dropdown → **Run**. Approve the OAuth prompt
(it asks for read-only Sheets + Drive). Read the **Execution log**: it prints the
resolved tab, whether the date column was found, the exact headers, today's row
count, and every day that has data. A wrong id or a renamed column shows up here
in ten seconds — not as an opaque CORS error later.

> **Access note:** the deployment below is **public** (Anyone). Anyone with the
> `/exec` URL can read the sheet's contents through it — and the underlying sheet
> is readable to anyone with its id. Keep nothing sensitive in that spreadsheet
> file (no costs, no personal data on hidden tabs). To lock it down later, redeploy
> with access **“Anyone within &lt;your domain&gt;”** and add Google Sign-In —
> the frontend already routes all network access through one file, so it's a
> contained change.

### 4. Deploy

1. **Deploy → New deployment**.
2. Type: **Web app**.
3. **Execute as: Me**. **Who has access: Anyone**.
4. **Deploy**, approve, and **copy the Web app `/exec` URL**.

Test it directly in a browser:

```
https://script.google.com/macros/s/…/exec?date=2026-07-08
```

You should get JSON with `"ok": true`.

### 5. Redeploying later — the one gotcha

When you change backend code, **Deploy → Manage deployments → edit (✏️) the
existing deployment → Version: New version → Deploy.**

**Never create a *new* deployment for an update** — that mints a *new* `/exec`
URL and silently orphans the frontend, which keeps calling the old one. Editing
the existing deployment keeps the URL stable. This is the single most common way
these projects break.

---

## Part 2 — Vercel (the frontend)

### Option A — Vercel dashboard (no CLI)

1. Push this repo to GitHub/GitLab/Bitbucket.
2. [vercel.com](https://vercel.com) → **Add New… → Project** → import the repo.
3. Set **Root Directory** to `web`. Framework preset auto-detects as **Vite**
   (build `npm run build`, output `dist` — already pinned in `web/vercel.json`).
4. **Environment Variables** → add:
   ```
   VITE_API_BASE_URL = https://script.google.com/macros/s/…/exec
   ```
   (the `/exec` URL from Part 1). Add it to Production, Preview, and Development.
5. **Deploy.** Every push to the default branch ships production; every PR gets a
   preview URL.

> `VITE_*` vars are inlined at **build** time. After changing `VITE_API_BASE_URL`
> in Vercel, trigger a **redeploy** so the new value is baked into the bundle.

### Option B — Vercel CLI

```bash
cd web
npm i -g vercel
vercel                     # link the project (set root to the current dir)
vercel env add VITE_API_BASE_URL   # paste the /exec URL, for all environments
vercel --prod              # build + deploy
```

### Custom domain

Vercel → Project → **Settings → Domains** → add your domain and follow the DNS
steps. No code changes.

---

## Verifying the whole path

1. Open the deployed frontend. It should load today's responses (or a clean
   "No responses on this date").
2. Submit a new response through the Google Form with today's **Date**. Within
   ~30 seconds (or immediately on **Refresh**) it appears — no redeploy.
3. Edit that row in the sheet; it updates on the next refresh. Delete it; it
   disappears. That round-trip confirms the whole live, no-cache path.
