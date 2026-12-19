# `@bubbots/core`

Shared cross-platform domain logic, pure helpers, prompt builders, and runtime-safe primitives used across `api`, `worker`, `web`, `desktop`, and `mobile`.

## Highlights

- **Domain helpers:** Pure utilities for accounts, billing, bots, calls, composer mentions, computers, deployments, integrations, locale/i18n, meetings, messages, models, peers, routines, runs, skills, and threads (`src/` organized into topic folders).
- **Shared primitives (`src/primitives/`):** `ClientError`, retry and backoff helpers (`retry`, `pollUntil`, `deadlineSignal`, `abortableDelay`, `parseRetryAfter`), bounded HTTP/JSON response readers, search tokens, and test async helpers (`@bubbots/core/test-async`).
- **Node-only subpaths:** Modules requiring Node APIs sit under `@bubbots/core/node/*` so browser, Electron preload/renderer, and mobile bundles never pull server dependencies (`pnpm checks` enforces import boundaries).

## Verification

```sh
pnpm --filter @bubbots/core check
pnpm --filter @bubbots/core test
```
