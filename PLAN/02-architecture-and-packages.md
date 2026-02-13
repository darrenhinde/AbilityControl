# Architecture and Package Structure

## High-level architecture

The system is split into shared core logic plus platform adapters.

1) Shared core decides behavior.
2) Adapters translate host events/tools into core contracts.
3) State layer persists workflow progress and guards ordering.

## Monorepo package layout

- `packages/ability-core`
  - canonical ability schema and validators
  - trigger matching and confidence scoring
  - workflow state machine and policy engine
  - context resolution and action orchestration interfaces

- `packages/ability-state`
  - `StateStore` interfaces
  - memory/file/sqlite implementations
  - lock manager and idempotency helpers

- `packages/ability-mcp-server`
  - MCP tool server wrapping core/state operations
  - Claude-side enforcement entry point for strict mode

- `packages/opencode-plugin`
  - OpenCode plugin entry + hooks
  - in-process calls to `ability-core` and `ability-state`

- `packages/claude-plugin`
  - Claude plugin artifact layout (`.claude-plugin`, `skills`, `agents`, `hooks`)
  - uses MCP tools exposed by `ability-mcp-server`

- `packages/test-harness`
  - shared fixtures, parity runner, stress tests, conformance checks

## Package dependency direction

- `ability-core` depends on no adapters.
- `ability-state` depends on `ability-core` types only.
- `ability-mcp-server` depends on `ability-core` + `ability-state`.
- `opencode-plugin` depends on `ability-core` + `ability-state`.
- `claude-plugin` depends on plugin assets + MCP client contract, not core internals.

## Core interfaces (v1)

- `AbilityDefinition`
- `WorkflowPlan`
- `ExecutionPolicy`
- `ContextEnvelope`
- `StateStore`
- `ActionGateway`
- `PolicyDecision`

## Plugin naming and distribution model

Product identity should be the same for users: `ability-control`.

Implementation detail:
- npm package identifiers must still be unique per artifact.
- recommended:
  - `@ability-control/opencode-plugin`
  - `@ability-control/claude-plugin`
  - `@ability-control/mcp-server`

This preserves one product name while keeping technically valid package distribution.
