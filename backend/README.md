# Backend

The backend is a Flask JSON API. SQLAlchemy stores user accounts in a local
SQLite database by default; the database file is created on first startup and
is ignored by Git.

## Run locally (PowerShell)

From the repository root:

```powershell
cd backend
if (-not (Test-Path ..\.venv\Scripts\Activate.ps1)) { python -m venv ..\.venv }
& ..\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
python -m app.main
```

The API listens on `http://127.0.0.1:5000`. The checked-in `.env.example`
contains local defaults and a Firebase credential path; copy it only when
`backend/.env` does not already exist so existing local secrets are preserved.

## Configuration

Set these values in `backend/.env` or in the process environment:

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_PATH` | `instance/personal_trainer.db` | SQLite file path; relative paths resolve from `backend/`. |
| `JWT_SECRET_KEY` | Development-only value | Secret used to sign auth tokens. Set a private value for local use. |
| `REGISTRATION_CODE` | — | Required server-side team code for new account registrations. Set a private value in `backend/.env` or the process environment; never expose it in frontend configuration. |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed browser origins. |
| `FLASK_DEBUG` | `true` | Enables Flask debug mode when true. |
| `GEMINI_API_KEY` | — | Secret API key for server-side Gemini requests. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model used for chat and workout generation. |
| `FIREBASE_CREDENTIALS_PATH` | `firebase-service-account.json` | Firebase service account JSON path; relative paths resolve from `backend/`. Keep the file ignored by Git. |
| `FIREBASE_CREDENTIALS_JSON` | — | Raw Firebase service account JSON from a secret environment setting. When non-empty, this takes precedence over `FIREBASE_CREDENTIALS_PATH`. Never commit its value. |

Registration requests to `POST /api/auth/register` must include the team code
as the JSON field `inviteCode`. The backend rejects registration with HTTP 403
when `REGISTRATION_CODE` is unset, empty, or does not match.

AI requests are sent to Google Gemini from the backend; the key is never
exposed to the frontend. The default model is listed with free-tier pricing,
but Google's quotas and data-use terms apply. Avoid sending sensitive health
information through AI features.

## Local Firestore

For local development, place the Firebase service account JSON in `backend/`
and set `FIREBASE_CREDENTIALS_PATH` in `backend/.env`; relative paths resolve
from `backend/`, and the example uses the ignored
`backend/firebase-service-account.json` file. For production, set
`FIREBASE_CREDENTIALS_JSON` to the raw service-account JSON in a secure
environment setting. A non-empty JSON value takes precedence over the path.
If neither value is configured, or the selected credential is missing or
invalid, Firestore reports a configuration error. Do not add credentials to
the frontend or commit them.

Firebase Admin initializes once on the first Firestore request. SQLite remains
the source of accounts and JWT authentication; Firestore records use the
authenticated SQLite user ID as `user_id`.

The local UI uses these authenticated API operations:

- `/api/tracking/workouts` and `/api/tracking/nutrition` support listing,
  creating, editing, and deleting the signed-in user's logs.
- `/api/workouts/generate` creates and saves an AI program;
  `/api/workouts/my-plans` lists, edits, and deletes saved programs.
- `/api/workouts/my-plans/<id>/completion` toggles a saved program exercise's
  completion mark.
- `/api/meal-plans` lists the signed-in user's saved AI-generated meal plans;
  `POST /api/meal-plans/generate` creates and saves a seven-day plan with
  breakfast, lunch, dinner, and a snack each day. `DELETE /api/meal-plans/<id>`
  removes an owned saved plan.
- `/api/exercises/library` lists the signed-in user's exercises generated from
  saved AI programs, accepts custom exercises with `POST`, and removes selected
  entries with `DELETE` (`ids` in the request body). Custom names must be
  unique within that user's library. Bulk deletion verifies ownership of every
  requested entry before removing any; exercises embedded in saved programs
  are not changed.

Unit tests mock Firestore service calls and do not require credentials or
network access. For the backend tests, run from `backend/`:

```powershell
python -m unittest discover -s tests -v
```

## Check the API

In another PowerShell terminal:

```powershell
Invoke-RestMethod http://127.0.0.1:5000/api/health
```

The response is JSON: `{"status":"ok"}`. JSON endpoints return JSON errors for
invalid JSON or unsupported content types as well.

Run the backend tests from `backend/`:

```powershell
python -m unittest discover -s tests
```

Account registration and login use SQLite. The health check and account API do
not initialize Firestore; workout and nutrition operations do.
