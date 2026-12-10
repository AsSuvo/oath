# Oath

Oath is a local-first workspace for study and work sessions, habit check-ins, and progress. It runs with Next.js, TypeScript, Tailwind CSS, and IndexedDB.

- **Timer** offers a stopwatch and 15-, 25-, and 50-minute countdowns. Sessions survive reloads, and countdowns save automatically when they finish or when Oath next opens. Saved sessions can be added, edited, and deleted.
- **Habits** supports daily, weekday, and times-per-week schedules, with yes/no, count, and minutes check-ins. History, weekly reviews, grace days, vacation pauses, comeback goals, and private reflections use local calendar dates. Optional cue-time reminders appear while Oath is open.
- **Stats** offers today, weekly, and monthly summaries. The weekly chart combines category hours and daily habit completion. The monthly calendars show daily intensity.
- **Settings** controls daily, weekly, and monthly focus goals, Watcher times, appearance, sounds, categories, demo data, and JSON backups.

## Setup

Use Node.js 20.9 or later.

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Use `npm run lint` to lint or `npm run build` to create a production build.

## Project layout

- `src/app` contains the routes and layouts.
- `src/components` holds UI controls, Recharts views, and the animated SVG Watcher.
- `src/store` holds shared UI state in Zustand.
- `src/lib/db` holds the Dexie schema, initial defaults, and the asynchronous repository. Browser storage is scoped to the site's origin and the browser profile.
- `src/lib/stats` contains pure aggregation, streak, and mood functions.
- `src/lib/utils` and `src/types` hold date helpers and backend-independent types.

Session timestamps are stored as UTC ISO strings. Habit check-ins use a local calendar date and a compound habit/date key. The database seeds four starter categories on creation. Finishing a timer saves its session and clears the active timer in one transaction. Worked intervals apportion focus time across local midnights and exclude pauses. Habit check-ins keep their original calendar date when the device time zone changes. An imported backup merges by record ID, applies the imported settings, and preserves an existing active timer.

The Watcher in the header follows the mouse across the workspace, including while the timer is idle. Its mood prioritizes a live timer, then the daily habit threshold, then missed habit and sleepy checks. Celebrations are claimed once per local date in the browser database. The app uses the browser’s reduced-motion preference and starts with sound off.

Weekly and monthly focus goals are optional and tracked independently from the standalone daily goal. Set weekday weights in Settings to split the weekly and monthly totals into daily targets. Zero skips that weekday. Weeks start on Monday and monthly splits use the actual dates in the month. Stats shows planned and logged time for each day.

## Cloud sync later

Add authentication and server-only Prisma access to Postgres. Map the repository records to user-owned rows, retaining stable record IDs and unique keys for each user's habit/date check-ins. Route authenticated sync through Route Handlers and derive ownership from the server session. Keep the browser repository for offline reads and writes, and sync queued mutations after reconnecting. Add revisions and deletion markers so a stale device can neither overwrite a newer edit silently nor restore a deleted record.
