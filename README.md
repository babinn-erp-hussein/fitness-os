# FITNESS OS

A personal fitness and health platform: workouts, nutrition, daily activity, sleep, body
measurements, lab records, analytics and an assistant that answers from the user's own data.

Built for Hussein Elmolla (Nov 2026). Free stack only, installable on a phone from a link.

## What is here

```
public/            the app (static, no build step)
  index.html       app shell, auth gate, navigation
  app.css          design system: dark by default, light theme, full RTL
  js/core.js       config, i18n (AR/EN), local-first store, sync engine, charts, UI kit
  js/app.js        shell wiring, dashboard, workout tracker, exercise library
  js/views2.js     nutrition, activity, sleep, body, health, analytics, assistant, goals,
                   planner, reports, settings
  js/config.js     backend settings (empty = local-only)
  sw.js            service worker (offline app shell)
  manifest.webmanifest, icons/
sql/schema.sql     PostgreSQL schema + row level security for a Supabase backend
tests/             node tests for the calculation and chart layer
```

## How it works

**Local-first.** Every write goes to IndexedDB immediately (localStorage fallback in
private mode) and is queued. The UI always reads from local state, so logging a set in a
basement gym works with no signal. When the device is online the queue is pushed and
deltas are pulled on load, on tab focus and every 45 seconds.

**Pluggable backend.** `js/core.js` defines one adapter interface (`signIn`, `signUp`,
`signOut`, `pull`, `push`). Two exist today: `local` (device only, no account) and
`supabase` (PostgREST + GoTrue over plain `fetch`, no SDK). Adding another backend is one
object, nothing else changes.

**Grounded assistant.** The assistant answers from the user's stored records with a
query layer, and every answer carries the period analysed and the method used. It says
what it cannot see instead of inventing data. No external AI service is required.

**Charts** are hand-written SVG (`lineChart`, `barChart`, `donut`, `sparkline`) so there
is no chart dependency and nothing loads from a CDN.

## Run it

```bash
cd public && python3 -m http.server 8099     # open http://localhost:8099
```

Deploying is copying `public/` to any static host over HTTPS (Surge, Netlify, GitHub
Pages, Firebase Hosting). The service worker needs HTTPS, except on localhost.

Install on a phone: open the link in Chrome (Android) or Safari (iOS) → menu → "Add to
Home screen". It then opens full screen like a native app.

## Backend (optional)

1. Create a free Supabase project.
2. Run `sql/schema.sql` in the SQL editor. It creates the tables, indexes, row level
   security (every row scoped to `auth.uid()`), and a private storage bucket for photos
   and lab reports.
3. Fill `public/js/config.js`:

```js
export default { backend: { kind: 'supabase', url: 'https://<ref>.supabase.co', anonKey: '<anon key>' } };
```

The anon key is public by design; RLS is what protects the data. The service role key is
never used in the browser.

## Features

| Area | State |
| --- | --- |
| Dashboard with 10 switchable widgets, day/week/month/year, period comparison | working |
| Workout logger: per-set weight/reps/RPE, duplicate/delete sets, RPE, notes, muscle groups | working |
| Exercise library: 32 seeded exercises, 12 muscle groups, custom exercises | working |
| Strength analytics: volume, sets, e1RM (Epley), personal records, per-exercise trend, plateau flag | working |
| Nutrition: meals, macros, 7-day trend, macro split | working |
| Daily activity: steps, distance, active minutes, energy | working |
| Sleep and recovery: duration, quality, resting HR, HRV, trend | working |
| Body measurements: weight and five circumferences, trend | working |
| Health records: any test, unit, lab reference range, out-of-range flag, trend | working |
| Assistant: strength, consistency, nutrition, sleep, steps, lab history | working |
| Goals with live progress | working |
| Weekly planner | working |
| Reports: daily/weekly/monthly summary, CSV export, print/PDF | working |
| Settings: profile, units, language, theme, export JSON, delete all | working |
| Arabic/English with full RTL, dark/light | working |

### Not implemented, and why

- **Apple HealthKit / Android Health Connect sync.** A web page cannot read either; it
  needs a native app. Entered manually for now, with a `source` field ready for a future
  bridge.
- **AI food photo recognition.** Needs a vision model API; skipped under the free-only
  rule rather than adding a paid dependency. Manual entry and a food database are in place.
- **Barcode scanning.** Needs a barcode database or a native camera bridge.
- **Native store apps.** $99/yr Apple, $25 Google; declined. The PWA covers both phones.
- **Push notifications.** Web push needs a server key; in-app reminders are used instead.

## Medical safety

The app stores values exactly as entered, keeps the laboratory's own reference range,
distinguishes manual from device readings, flags out-of-range values for a doctor's
review, and never diagnoses or suggests medication. Nutrition estimates are labelled as
estimates. Nothing imposes appearance goals.

## Tests

```bash
node tests/core.test.mjs     # 21 checks: e1RM, volume, date math, charts, i18n, seeds
```
