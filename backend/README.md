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
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed browser origins. |
| `FLASK_DEBUG` | `true` | Enables Flask debug mode when true. |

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
