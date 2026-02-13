# Execution Backlog (Phase Tasks)

This backlog turns the phased plan into executable work items.

## Phase 0 - Design freeze

- [ ] Define v1 interfaces: `AbilityDefinition`, `ContextEnvelope`, `StateStore`, `ActionGateway`.
- [ ] Lock package boundaries and dependency rules.
- [ ] Create architecture decision records for strict mode enforcement model.
- [ ] Approve risk baseline and monitoring requirements.

## Phase 1 - Canonical schema

- [ ] Move to one schema source in `ability-core`.
- [ ] Add schema migration helper for legacy abilities.
- [ ] Add validation error taxonomy.
- [ ] Add unit tests for valid/invalid edge cases.

## Phase 2 - State engine

- [ ] Implement `StateStore` interface.
- [ ] Add in-memory adapter with TTL cleanup.
- [ ] Add file adapter with durable writes.
- [ ] Add idempotency and optimistic locking checks.
- [ ] Add recovery tests for interrupted workflows.

## Phase 3 - Workflow executor

- [ ] Implement ordered step executor.
- [ ] Add per-step timeout/retry policy.
- [ ] Add rollback handler execution and logging.
- [ ] Implement strict/flexible/suggestive branching behavior.
- [ ] Add integration tests for all failure actions.

## Phase 4 - Context engine

- [ ] Implement context resolver with precedence rules.
- [ ] Add conditional context evaluation.
- [ ] Add context budget limits and deterministic trimming.
- [ ] Add secret/path redaction filters.
- [ ] Add resolver unit tests with provenance assertions.

## Phase 5 - OpenCode adapter

- [ ] Build OpenCode adapter package.
- [ ] Wire event hooks to core orchestration lifecycle.
- [ ] Replace legacy orchestration pathways.
- [ ] Add OpenCode E2E fixtures.

## Phase 6 - MCP + Claude plugin

- [ ] Implement MCP tools for workflow/state operations.
- [ ] Build Claude plugin assets (`skills`, `agents`, `hooks`).
- [ ] Add strict-mode enforcement flow through MCP checks.
- [ ] Add startup compatibility handshake and fail-fast behavior.
- [ ] Add Claude+MCP E2E fixture tests.

## Phase 7 - Hardening and parity

- [ ] Build parity runner across OpenCode and Claude+MCP.
- [ ] Add soak tests for memory and timer/listener stability.
- [ ] Add concurrency stress tests for lock/idempotency.
- [ ] Publish parity and reliability reports.

## Phase 8 - Release and migration

- [ ] Finalize package versioning and changelogs.
- [ ] Publish compatibility matrix.
- [ ] Provide migration docs and helper scripts.
- [ ] Run release checklist and rollback drill.
