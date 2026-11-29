# Personal Trainer AI

Personal Trainer AI helps users create training and meal plans, track progress,
and reduce the effort needed to start a healthier routine.

## Run the app locally

Start the backend and frontend in separate PowerShell terminals from the
repository root.

Backend terminal:

```powershell
cd backend
if (-not (Test-Path ..\.venv\Scripts\Activate.ps1)) { python -m venv ..\.venv }
& ..\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m app.main
```

Frontend terminal:

```powershell
cd frontend/app
pnpm install
Copy-Item .env.example .env
pnpm dev
```

Open the Vite URL shown in the frontend terminal (normally
`http://localhost:5173`). The auth page checks `GET http://127.0.0.1:5000/api/health`
and shows whether the backend is reachable. The backend creates its SQLite
database at `backend/instance/personal_trainer.db` by default; `.db` files are
ignored by Git.

See [backend/README.md](backend/README.md) for backend environment variables
and [frontend/app/README.md](frontend/app/README.md) for frontend configuration.
