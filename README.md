# Chart — Symptom & Pain Journal

A single-page, static web app for logging pain and symptoms in seconds,
spotting patterns over time, and generating a clean PDF report to bring
to a doctor. No backend, no database, no sign-in — everything is stored
in the browser's `localStorage` on the visitor's own device.

- **Stack:** plain HTML/CSS/JS + Tailwind (compiled locally) + Chart.js + jsPDF (both vendored)
- **Build step:** `npm run build` regenerates `styles.css` (already committed, so deploys work as-is)
- **External requests:** none at runtime except the Google Fonts stylesheet
- **Storage:** `window.localStorage`, key `chart:data:v1`

## Why there's no CDN

An earlier version loaded Tailwind from a cdnjs URL that doesn't exist — cdnjs ships
Tailwind's *build tooling*, not a browser runtime — so none of the utility classes applied
and the page rendered essentially unstyled. Tailwind is now compiled ahead of time into
`styles.css`, and Chart.js / jsPDF are vendored under `vendor/`. Nothing can silently
fail to load.

If you change any markup or class names, regenerate the stylesheet:

```bash
npm install
npm run build
```

## Test it on Vercel

### Option A — Vercel CLI (fastest)

```bash
npm i -g vercel        # if you don't already have it
cd chart-symptom-journal
vercel                 # follow the prompts, accept defaults
```

Vercel auto-detects this as a static project (no framework, no build
command needed). It will give you a preview URL like
`https://chart-symptom-journal-xxxx.vercel.app` immediately.

Run `vercel --prod` when you're happy with it to get a stable production URL.

### Option B — Vercel dashboard (no CLI)

1. Push this folder to a new GitHub repo.
2. Go to [vercel.com/new](https://vercel.com/new) and import that repo.
3. Framework preset: **Other** (or "No Framework"). Build command: leave blank.
   Output directory: leave blank (root).
4. Click **Deploy**. You'll get a live URL in under a minute.

### Option C — Drag and drop

1. Go to [vercel.com/new](https://vercel.com/new).
2. Drag the whole project folder onto the page.
3. Deploy — done.

## Test it locally first (optional)

```bash
npm run dev
```

This runs `npx serve` and opens the app at `http://localhost:3000`.
(You can also just double-click `index.html` — it works fully offline
since all storage is local, though the CDN scripts need an internet
connection to load the first time.)

## What's included

- **Log** — one-tap pain slider (1–10) + symptom chips + optional detail
  (location, duration, trigger, medication, mood, notes)
- **History** — searchable, filterable timeline; inline edit and delete
- **Trends** — pain-over-time line chart and symptom-frequency chart
- **Report** — doctor-ready **PDF export**, **CSV export**, and print view
- **Settings** — condition focus, JSON backup/restore, clear-data, privacy note

## Notes on data

Because storage is per-browser (`localStorage`), data does not sync across
devices or browsers, and clearing site data / browsing history will erase it.
Encourage users to use **Settings → Download backup** regularly, and
**Restore from backup** to move data to a new browser or device.

If you later want real accounts and cross-device sync, swap the `Store`
object in `index.html` for calls to a backend (e.g. a Vercel Serverless
Function + a database, or Vercel KV) — everything else in the app already
reads/writes through that one `Store.load()` / `Store.save()` interface.
