# PulseAI frontend

PulseAI is a React + Vite frontend written in TypeScript with React Router for
client-side navigation. Account creation and sign-in use the Flask API.

## Development

```sh
pnpm install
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
- `src/data/` contains isolated mock data and behavior that can later be
  replaced by API adapters.
- `src/styles/tokens.css` defines the shared visual tokens; page styles live in
  `src/styles/`.

Account creation sends the first name, last name, email, and password to
`POST /api/auth/register`; the backend saves the account in SQLite and returns
a session token. Sign-in uses `POST /api/auth/login`. The dashboard displays
the signed-in account's saved name and email. Its workout, progress, coaching,
and integration sections remain sample data and are labeled as such. On page
load, the auth screen calls `GET /api/health` through the modular client in
`src/api/`; the connection status is shown below the form.

Set `VITE_API_URL` in `.env` to the backend base URL. The default is
`http://127.0.0.1:5000`. Copy `.env.example` to `.env` to set it explicitly.
The backend allows the local Vite origins on port 5173 by default.

The dashboard still uses mock metrics, workout, coaching, activity, and
schedule data; checklist actions and AI responses are simulated locally.
