# `@bubbots/adapter-kit`

Provider-neutral interfaces, capability descriptors, execution contexts, and domain errors shared between core application layers and concrete implementations in `packages/adapters`.

## Purpose

- Keeps `apps/*`, `@bubbots/core`, and `@bubbots/db` decoupled from vendor SDKs and transport protocols.
- Defines contract types and error classes across provider families: agent runtimes, computers/sandboxes, connectors/integrations, cloud agents, decision/auto-review models, billing, payment wallets, object storage, secret stores, voice, email, messaging, meetings, analytics, and background jobs.

## Verification

```sh
pnpm --filter @bubbots/adapter-kit check
pnpm --filter @bubbots/adapter-kit test
```
