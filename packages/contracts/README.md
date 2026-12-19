# `@bubbots/contracts`

Shared Zod schemas, wire DTOs, oRPC API contracts, A/B experiment keys, and message-block validators used by both API servers and client apps (`web`, `desktop`, `mobile`).

## Highlights

- **RPC contract (`src/rpc/app-contract.ts`):** Defines input/output schemas for accounts, spaces, organizations, bots, threads, artifacts, pages, billing, computers, integrations, meetings, models, routines, and skills.
- **Experiments & labs:** Centralizes feature flags (`src/labs.ts`) and A/B test definitions (`src/experiments.ts`).
- **Focused subpaths:** Exposes runtime-safe subpaths such as `@bubbots/contracts/content-security-policy`, `@bubbots/contracts/client-build`, `@bubbots/contracts/network-host`, `@bubbots/contracts/user-devices`, and `@bubbots/contracts/test-timing`.

## Verification

```sh
pnpm --filter @bubbots/contracts check
pnpm --filter @bubbots/contracts test
```
