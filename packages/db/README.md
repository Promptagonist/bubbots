# `@bubbots/db`

PostgreSQL data layer backed by Prisma 7 and `pg`, providing row-level security (RLS), field-level envelope encryption, JSON column validators, and fenced distributed leases.

## Highlights

- **Schema & migrations (`prisma/`):** Prisma schema (`prisma/schema.prisma`) and sequential SQL migrations (`prisma/migrations/`, with `-- deferred` support for safe zero-downtime column drops).
- **Row-level security (`src/database/row-security.ts`):** `AsyncLocalStorage`-backed `DbContext` (`runAsTenant` for space/user scoping and audited `runAsSystem` for cross-tenant jobs).
- **Content encryption (`src/encryption/`):** Per-space AES-256-GCM envelope encryption for messages, events, summaries, memory documents, and vaults (`docs/content-encryption.md`).
- **Shared persistence primitives (`src/database/`):** `withLease` for distributed locking, `readJsonColumn` / `reportJsonColumnOnce` for validated JSON columns, and `withTransactionRetry` for serializable retries.

## Verification

```sh
pnpm --filter @bubbots/db generate
pnpm --filter @bubbots/db check
pnpm --filter @bubbots/db test
```
