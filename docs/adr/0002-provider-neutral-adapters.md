# ADR 0002: Provider-Neutral Interfaces and Isolated Adapters

- **Status:** Accepted
- **Related Packages:** [`packages/adapter-kit`](../../packages/adapter-kit/README.md)

## Context

Bub Bots supports interchangeable LLM runtimes, sandboxes/computers, secret stores, memory engines, object storage, billing, voice, meetings, and messaging apps across cloud-hosted and self-hosted deployments. Tightly coupling product workflows to a single vendor SDK or branching application logic on vendor names makes self-hosting brittle and leaks vendor assumptions into APIs and UI.

## Decision

1. **Provider-neutral contracts in `@bubbots/adapter-kit`:** Core domain packages, apps (`api`, `worker`, `web`, `mobile`, `desktop`), and shared code depend only on capability descriptors, typed errors, and interfaces defined in `@bubbots/adapter-kit`.
2. **Strict provider isolation in `@bubbots/adapters`:** Each vendor implementation lives under `packages/adapters/src/providers/<family>/<id>/` and never imports another provider's folder. Logic shared across multiple providers in a family lives in neutral domain folders under `packages/adapters/src/<family>/`.
3. **Optional dynamic loading & mechanical enforcement:** Optional heavy or rarely used vendor SDKs load via dynamic `import()` when configured. Outside adapters, provider IDs are treated as opaque strings; capabilities, settings fields, and UI metadata come from adapter descriptors, enforced by `pnpm checks` (`import-boundaries`, `no-vendor-files-outside-providers`, `no-vendor-names-outside-adapters`).

## Consequences

- New backends can be added with offline conformance tests without modifying core routes, DB schemas, or client apps.
- Cross-provider helpers require explicit placement outside `providers/` so vendor coupling cannot creep back in.
