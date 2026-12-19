# ADR 0003: PostgreSQL Row-Level Security and Envelope Encryption

- **Status:** Accepted
- **Related Docs:** [`docs/content-encryption.md`](../content-encryption.md)

## Context

Bub Bots stores multi-tenant spaces, chat threads, memory documents, and credentials in PostgreSQL. Application bugs in query filters or unencrypted database dumps must not leak one tenant's data to another or expose conversation content at rest.

## Decision

1. **Tenant isolation via PostgreSQL RLS & `AsyncLocalStorage`:** Every database operation executes inside an explicit `DbContext` (`runAsTenant` scoped to `{ spaceId, userId }` or an audited `runAsSystem(reason, fn)` bypass) defined in `packages/db/src/database/row-security.ts`. Connection settings populate `app.*` session variables; without a context, protected tables return no rows and reject writes.
2. **Envelope encryption for user content:** When `CONTENT_ENCRYPTION` is enabled (the default on server installs), `packages/db/src/encryption/content-encryption.ts` encrypts registered model fields (`ENCRYPTED_MODELS`) using per-space 256-bit data keys stored wrapped (AES-256-GCM) in `space_keys` under master keys (`ENCRYPTION_MASTER_KEYS` or fallback `ENCRYPTION_KEY`).
3. **Queryable metadata & search tokens:** Narrow scalar keys (`plainKeys`, e.g., `kind`, `status`) and keyed search tokens allow SQL filtering and history search without keeping message or memory bodies in plaintext. Sealed credential columns are cataloged in `packages/adapters/src/secrets/secret-holder-columns.json` for write-ahead cleanup.

## Consequences

- Cross-tenant background jobs, webhooks, and startup routines must explicitly enter `runAsSystem` with an auditable reason string.
- Any new sensitive content column or sealed credential column requires registration in `ENCRYPTED_MODELS` or `secret-holder-columns.json`.
