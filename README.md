# Lean-Bulk Tracker

Mobile-first PWA for logging meals, workouts and body numbers against a weekly lean-bulk plan. Single user, no accounts, all data in IndexedDB on the device. Built from `../plan.md`.

## Privacy

- All logs live in the browser's IndexedDB on the device. Nothing is sent anywhere by default.
- With Google Drive sync turned on, the app talks to `accounts.google.com` (sign-in) and `www.googleapis.com` (Drive) directly from the device. It asks for the `drive.file` scope only, so it can see nothing in Drive except the one file it creates. No other server is involved, and the hosting site (GitHub Pages) only serves the app's code.
- No analytics, no tracking, no third-party scripts other than Google's sign-in library, loaded only when you tap Sign in.
- The Google client ID in the build is a public identifier, not a secret. It is injected at build time from a repository variable and is not committed.

## Run

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # vitest: scoring, streaks, weekly review, repo snapshots, export/import
npm run build      # type-check + production build to dist/
npm run preview    # serve dist/ (service worker + manifest active)
```

Install on a phone: open the preview or deployed URL in Safari/Chrome and "Add to Home Screen". Works offline after the first load.

## Layout

- `src/lib/` pure logic: `types.ts`, `dates.ts` (local YYYY-MM-DD, Monday weeks), `seed.ts` (the plan from section 8), `scoring.ts` (daily score and streaks), `review.ts` (Monday suggestion rules, trend line), `progress.ts` (range summaries), `units.ts`.
- `src/db/` Dexie schema (`db.ts`) and a thin repository (`repo.ts`) so a sync layer can be added later without touching screens.
- `src/screens/` Today, Progress, Review, Plan, Settings.
- `src/components/ui.tsx` shared cards, sheet, stepper, segmented control.

## Behaviour notes

- Plan edits apply from today forward. Each meal log stores a snapshot of the planned meal at logging time, so past days never change.
- The score is never stored. It is recomputed from logs, so formula changes apply everywhere.
- Gym sessions count as done when at least one set is checked. Swim, football and optional rest-day walks use "Mark session done".
- Theme follows the system by default; override in Settings.

## Hosting

Pushes to `main` build and deploy to GitHub Pages via `.github/workflows/deploy.yml`. Set the repository variable `VITE_GOOGLE_CLIENT_ID` (Settings > Secrets and variables > Actions > Variables) and add the Pages origin (for example `https://<user>.github.io`) to the OAuth client's authorized JavaScript origins.

## Google Drive sync (optional)

Data stays on the device. With sync on, the app also keeps one JSON file in a "Lean-Bulk Tracker" folder in your own Google Drive and merges it on every device where you sign in with the same Google account. Newest change wins per record. Offline logging is unaffected; it syncs when back online, when the app comes to the foreground, and a few seconds after any change. Photos stay local.

The app uses the `drive.file` scope, so it can only see the file it created. No server is involved.

### One-time setup

1. Open https://console.cloud.google.com, create a project (any name).
2. APIs & Services > Library: enable **Google Drive API**.
3. APIs & Services > OAuth consent screen: External, fill app name and your email, add yourself under Test users. Scopes: add `.../auth/drive.file`, `openid`, `email`, `profile`.
4. APIs & Services > Credentials > Create credentials > OAuth client ID > Web application.
   Authorized JavaScript origins: `http://localhost:5173` and the HTTPS address where you host the app.
5. Copy the client ID into `app/.env`:

   ```
   VITE_GOOGLE_CLIENT_ID=xxxxxxxx.apps.googleusercontent.com
   ```

6. Rebuild. Settings > Google Drive sync > Sign in with Google.

The client ID is public by design; access is tied to the user who signs in and to the origins you listed.
