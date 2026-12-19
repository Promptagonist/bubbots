# ADR 0001: Direct Run Start and Backup Jobs

- **Status:** Accepted
- **Related Docs:** [`docs/run-execution.md`](../run-execution.md)

## Context

Interactive agent turns and background tasks need low latency when the originating process is healthy, while still surviving process crashes, deployments, and transient failures across multiple API and worker instances. Polling loops or mandatory queue hops add tail latency and create head-of-line blocking between unrelated bots or spaces.

## Decision

1. **Direct start in the originating process:** When an API or worker transaction commits work that makes a run due, it records the run state and schedules a durable Graphile Worker backup job in the transaction (keyed cleanly with a `run-at` set to the attempt timeout plus a small margin). Immediately after commit, the caller nudges execution via `wakeRun` from `@bubbots/adapters`, and `RunStarter` begins executing in-process without waiting on a global queue or slot.
2. **Atomic lease & fence ownership:** Across API and worker instances, `withLease` in `@bubbots/db` and executor lease/fence checks ensure each run executes once at a time.
3. **Resilience & drain:** On normal completion, the backup job is deleted; on crash or lost handover, the backup job or the worker's 5-second recovery scan resumes the runnable row. Stopping processes hand in-flight runs over via realtime fanout (or drain turns when `RUN_DRAIN_ENABLED` is active).

## Consequences

- Zero queue-hop latency on the happy path and isolation between independent runs.
- Every state transition must be idempotent and fenced so concurrent recovery never double-executes a step.
