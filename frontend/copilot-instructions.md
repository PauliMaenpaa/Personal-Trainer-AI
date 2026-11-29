# Frontend contributor instructions

- Work in `frontend/app/`; integrate with the backend through `src/api/`.
- Keep React pages focused on presentation and interaction. Put HTTP calls in
  feature API modules, shared contracts in `src/types/`, and reusable auth
  state in `src/features/auth/`.
- Use the existing authenticated API client and session helpers rather than
  duplicating token handling or request/error logic.
- Do not add shipped mock/demo records. Use the backend and clear empty states;
  keep any test fixtures in the test suite.
- Follow the shared CSS tokens and page stylesheet organization. Use supplied
  Figma references when available; otherwise preserve the existing visual
  system and responsive behavior.
- Preserve existing API contracts and run `pnpm run typecheck`, `pnpm run lint`,
  and `pnpm run build` after frontend changes.
