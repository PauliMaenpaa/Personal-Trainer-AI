# PulseAI frontend

PulseAI is a React + Vite frontend written in TypeScript with React Router for
client-side navigation. Account creation and sign-in use the Flask API.

## Development

```powershell
cd frontend\app
pnpm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
pnpm dev
```

Useful checks:

```sh
pnpm typecheck
pnpm build
pnpm lint
```

## Source layout

- `src/features/auth/` contains the sign-in and create-account screen.
- `src/features/dashboard/` contains the dashboard screen and its components.
- `src/types/` contains shared TypeScript contracts.
- `src/styles/tokens.css` defines the shared visual tokens; page styles live in
  `src/styles/`.

Account creation sends the first name, last name, email, and password to
`POST /api/auth/register`; the backend saves the account in SQLite and returns
a session token. Sign-in uses `POST /api/auth/login`. The dashboard displays
the signed-in account's saved name and email. Nutrition entries, workout logs,
saved programs, generated weekly meal plans, and program exercise completion
marks use authenticated Flask API calls and persist in Firestore. The exercise
library starts empty for each user and is populated with unique exercises from
their saved AI-generated programs. Users can also add custom exercises and
bulk-delete selected library entries; removing a library entry does not remove
copies stored in saved programs. The dashboard summary and recent activity are
loaded from the signed-in user's workout and nutrition logs, saved workout
programs, and saved meal plans. When there is no saved activity, the dashboard
shows empty states instead of sample workouts, progress, or schedule data. The
dashboard's AI Trainer chat does not automatically include saved activity.
Exercises in saved workout plans and meals in generated meal plans can be sent
to their respective log forms with plan values prefilled for review.
On page load, the auth screen calls `GET /api/health` through the modular
client in `src/api/`; the connection status is shown below the form.

Set `VITE_API_URL` in `.env` to the backend base URL. The default is
`http://127.0.0.1:5000`. Copy `.env.example` to `.env` to set it explicitly.
The backend allows the local Vite origins on port 5173 by default.

Nutrition targets and hydration amounts are still held in local React state;
meal entries, workout logs, saved workout plans, meal plans, and plan completion
marks are persisted by the backend in Firestore.
Progress Analytics summarizes saved workout and nutrition logs over 7, 30, or
90 days, including estimated strength changes when an exercise has multiple
entries. The current tracking API returns the latest 100 records of each type,
so older entries beyond that limit are not included in the statistics.

## Local full-stack verification

Run the backend in one PowerShell terminal from the repository root:

```powershell
cd backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
python -m app.main
```

Set a local `REGISTRATION_CODE`, `JWT_SECRET_KEY`, and `FIREBASE_CREDENTIALS_PATH`
in `backend/.env`. The credential path must point to a Firebase service account
JSON file, which must remain local and ignored by Git. Set `GEMINI_API_KEY` if
you want to generate a workout plan from the UI.

Run the frontend in a second terminal:

```powershell
cd frontend\app
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
pnpm dev
```

Open the Vite URL (normally `http://localhost:5173`), create or sign in to a
local account, then verify:

1. Add, edit, and delete a workout log and a nutrition entry; confirm the lists
   and daily macro totals update.
2. Generate a saved workout plan (requires `GEMINI_API_KEY`), confirm its
   exercises appear in the personal Exercise Library, change the plan's goal,
   mark/unmark an exercise complete, and delete the plan.
3. Generate a weekly meal plan (requires `GEMINI_API_KEY`), review its seven
   days, reload the page and confirm it remains, then delete it and verify it
   disappears from the saved plan list.
4. Add a custom exercise, reload the page to confirm it remains, select multiple
   library entries, and delete them. Confirm the deleted entries are gone while
   any exercises embedded in saved programs remain.
5. Reload the page and restart the backend; confirm saved logs, programs, and
   completion marks remain. Nutrition targets and hydration are not persisted.
6. Sign out and back in; confirm the existing SQLite/JWT authentication and
   Gemini chat still work.

Backend unit tests mock Firestore, so they remain offline. The real local
Firestore path can be verified through the authenticated UI actions above.
