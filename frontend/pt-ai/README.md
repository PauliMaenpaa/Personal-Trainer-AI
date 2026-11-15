# PulseAI frontend

PulseAI is a React + Vite frontend. The UI is being migrated to TypeScript and
uses React Router for client-side navigation. Authentication is currently a
local mock flow; no backend requests are made.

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

- `src/pages/` contains route-level screens (`LoginPage` and the dashboard
  page).
- `src/components/dashboard/` contains the dashboard shell and reusable
  progress, workout, coaching, chart, and schedule widgets.
- `src/types/` contains shared TypeScript contracts.
- `src/data/` contains isolated mock data and behavior that can later be
  replaced by API adapters.
- `src/styles/tokens.css` defines the shared visual tokens; page styles live in
  `src/styles/`.

The sign-in and create-account forms validate locally and redirect to
`/dashboard` using mock user data. The dashboard uses mock metrics, workout,
coaching, activity, and schedule data; checklist actions and AI responses are
simulated locally. API integration is intentionally out of scope for this
frontend scaffold.
