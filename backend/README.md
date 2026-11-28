# Backend

The backend is a Flask JSON API. SQLAlchemy stores user accounts in a local
SQLite database by default; the database file is created on first startup and
is ignored by Git.

## Run locally (PowerShell)

From the repository root:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m app.main
```

The API listens on `http://127.0.0.1:5000`. Copying `.env.example` is optional;
without it, the same local defaults are used.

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

Registration requests to `POST /api/auth/register` must include the team code
as the JSON field `inviteCode`. The backend rejects registration with HTTP 403
when `REGISTRATION_CODE` is unset, empty, or does not match.

AI requests are sent to Google Gemini from the backend; the key is never
exposed to the frontend. The default model is listed with free-tier pricing,
but Google's quotas and data-use terms apply. Avoid sending sensitive health
information through AI features.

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

Account registration and login use SQLite. Existing workout, nutrition, and
workout-plan routes still use the project's Firestore service and require its
credentials when those routes are called; they are not needed for the local
health check or account API.
