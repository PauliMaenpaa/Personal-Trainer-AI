# PulseAI

PulseAI is a personal-training app for creating AI-assisted workout and weekly
meal plans, recording workouts and meals, and reviewing progress.

## Project overview and architecture

The React client calls the Flask JSON API through shared, typed API modules.
Protected requests include the signed-in user's JWT. SQLite, via
Flask-SQLAlchemy, stores user accounts and password hashes; PyJWT tokens are
issued after registration or login. Firebase Admin and Cloud Firestore store
user-scoped workout and nutrition logs, saved workout and meal plans, plan
completion marks, and exercise-library entries. Firestore records are scoped
to the authenticated SQLite user ID.

Gemini requests run on the backend, so the API key is not exposed to the
browser. The frontend keeps the JWT and user summary in `sessionStorage`.
Firestore calls are isolated behind backend service modules; unit tests mock
these calls and do not require Firebase credentials or network access.

## Used technologies

- **Frontend:** React, TypeScript, Vite, React Router, HTML, CSS, and the
  Tailwind CSS Vite plugin. Figma is used as a visual-reference workflow when
  design references are provided; it is not a runtime dependency.
- **Backend:** Python, Flask, Flask-CORS, Flask-SQLAlchemy, Werkzeug password
  hashing, PyJWT, SQLite, Firebase Admin SDK, Cloud Firestore, Google Gemini
  API, and Gunicorn.
- **Cloud, infrastructure, and CI/CD:** Microsoft Azure App Service
  (`pulse-ai`) and Azure Storage Static Website (`pulseaiui`) in resource group
  `tekoäly-projekti`; GitHub Actions workflows in
  `.github/workflows/main_pulse-ai.yml` and
  `.github/workflows/deploy-frontend.yml`.
- **Testing and tooling:** Python `unittest`, TypeScript typechecking, ESLint,
  Vite production builds, and pnpm.

## Repository structure

```text
.github/workflows/          Azure backend and frontend deployment workflows
backend/
  app/api/v1/               Flask blueprints, request validation, auth guard
  app/core/                 Environment-backed application configuration
  app/db/                   SQLAlchemy setup
  app/models/               SQLite account model
  app/services/             Auth, AI, analytics, and Firestore services
  tests/                    Offline unittest suites
frontend/app/
  src/api/                  Shared API client and feature API modules
  src/features/             Auth and dashboard pages/components
  src/types/                Shared TypeScript contracts
  src/styles/               Shared tokens and page styles
```

The repository root is the recommended location for the local Python
environment (`.venv/`). Do not create a second environment under `backend/`.

## Local development

Use Python 3.13, Node.js 20, and pnpm 9 (the versions used by CI). From the
repository root, create the Python environment and install backend dependencies:

```powershell
if (-not (Test-Path .venv\Scripts\python.exe)) { py -3.13 -m venv .venv }
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
if (-not (Test-Path backend\.env)) { Copy-Item backend\.env.example backend\.env }
```

Set the local values in `backend/.env`, then start the backend in one terminal:

```powershell
Set-Location backend
& ..\.venv\Scripts\python.exe -m app.main
```

In another terminal, install frontend dependencies and start Vite:

```powershell
Set-Location frontend\app
corepack pnpm install --frozen-lockfile
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
pnpm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The
backend defaults to `http://127.0.0.1:5000`. If dependencies were installed
with npm instead, start the frontend with `npm run dev`; pnpm is recommended
because the repository and deployment workflow use its lockfile.

### Environment variables

Set backend values in `backend/.env` for local development, or as App Service
application settings in Azure. The examples contain placeholders only.

| Variable | Local default or use |
| --- | --- |
| `DATABASE_PATH` | `instance/personal_trainer.db`; relative paths resolve from `backend/`. In Azure, point it to an App Service persistent location. SQLite is not a shared database for scaled-out instances. |
| `JWT_SECRET_KEY` | Local development placeholder. Use a private, stable secret in Azure so issued tokens remain verifiable. |
| `REGISTRATION_CODE` | Required private code for account registration. |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173`; in Azure, use the deployed frontend origin. |
| `FLASK_DEBUG` | `true` locally; set to `false` in production. |
| `GEMINI_API_KEY` | Optional locally; required for Gemini chat and plan generation. Keep it server-side. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite`. |
| `FIREBASE_CREDENTIALS_PATH` | Local service-account JSON file path, default `firebase-service-account.json`; relative paths resolve from `backend/`. |
| `FIREBASE_CREDENTIALS_JSON` | Raw service-account JSON for a secure Azure setting. When non-empty, it takes precedence over `FIREBASE_CREDENTIALS_PATH`. |
| `VITE_API_URL` | Frontend build-time backend base URL; local example is `http://127.0.0.1:5000`. Required for production builds and contains no secret. |

Keep `.env` files, service-account JSON, and local SQLite databases out of Git.
The repository ignore rules cover these files. Never put credentials in
frontend configuration or tracked examples.

## Tests and quality checks

Run backend tests from the repository root:

```powershell
Set-Location backend
& ..\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Run frontend checks from `frontend/app/`:

```powershell
pnpm run typecheck
pnpm run lint
$env:VITE_API_URL = "http://127.0.0.1:5000"
pnpm run build
```

The `package.json` scripts can also be invoked with `npm run` when dependencies
are installed with npm; the checked-in lockfile and deployment workflow use
pnpm.

## Azure deployment

Both deployment workflows run on pushes to `main`; the backend workflow also
supports manual dispatch. The frontend workflow builds when
`frontend/app/**` or its workflow changes, then uploads `dist/` to the Azure
Storage `$web` container. The backend workflow installs
`backend/requirements.txt`, packages `backend/`, and deploys to the `pulse-ai`
App Service.

Configure these App Service application settings without committing their
values:

- `FIREBASE_CREDENTIALS_JSON` — service-account JSON stored as a secret setting.
- `DATABASE_PATH` — a persistent App Service path; SQLite does not support
  sharing between multiple scaled-out instances.
- `CORS_ORIGINS` — the exact deployed Azure Storage website origin.
- `REGISTRATION_CODE` and `JWT_SECRET_KEY` — private, stable authentication
  settings.
- `GEMINI_API_KEY` — Gemini secret key.
- `FLASK_DEBUG=false`.

Set `VITE_API_URL` to the deployed backend base URL in the frontend workflow's
build environment. The frontend deployment also requires the GitHub Actions
variable `AZURE_STORAGE_ACCOUNT` and secret `AZURE_STORAGE_SAS_TOKEN`; the
backend workflow uses its configured App Service publish-profile secret.
