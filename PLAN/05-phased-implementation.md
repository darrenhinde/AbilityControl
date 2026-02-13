# Phased Implementation Plan

## Delivery strategy

Implement in small phases with hard validation gates. Do not start a new phase until current phase tests pass.

## Phase 0 - Design freeze and contracts

Goal:
- finalize architecture and interface contracts

Deliverables:
- core types/contracts draft
- package boundaries and dependency rules
- risk register baseline

Validation gate:
- architecture review approved

## Phase 1 - Canonical schema and policy model

Goal:
- one source of truth for ability definitions and modes

Deliverables:
- `ability-core` schema + parser
- mode and policy definitions

Validation gate:
- schema unit tests pass (valid/invalid cases)
- fixture migration report produced

## Phase 2 - State engine and transition validator

Goal:
- deterministic state transitions with persistence

Deliverables:
- `ability-state` interfaces and memory/file adapters
- transition validator + idempotency logic

Validation gate:
- transition unit tests pass
- restart recovery integration test passes

## Phase 3 - Workflow executor

Goal:
- ordered step execution with retries/timeouts/rollback hooks

Deliverables:
- executor in `ability-core`
- strict/flexible/suggestive mode behavior

Validation gate:
- workflow integration tests pass
- failure mode tests pass

## Phase 4 - Context engine

Goal:
- deterministic context resolution with policy and limits

Deliverables:
- context resolver
- conditional loading and budget controls
- redaction and provenance tagging

Validation gate:
- context unit tests pass
- bounded payload regression tests pass

## Phase 5 - OpenCode adapter

Goal:
- run full flow in OpenCode with direct core usage

Deliverables:
- adapter package and hook integration
- migration from legacy plugin logic

Validation gate:
- OpenCode E2E scenarios pass
- parity baseline generated

## Phase 6 - MCP server and Claude plugin

Goal:
- enforce ordered flows in Claude via MCP-backed policy checks

Deliverables:
- `ability-mcp-server` MCP tools
- `claude-plugin` assets (`skills`, `agents`, `hooks`)

Validation gate:
- Claude+MCP integration tests pass
- out-of-order blocking works in strict mode

## Phase 7 - Cross-platform parity and hardening

Goal:
- ensure behavior equivalence and production readiness

Deliverables:
- parity report (OpenCode vs Claude+MCP)
- perf/memory/stability improvements

Validation gate:
- soak tests pass
- memory growth within budget

## Phase 8 - Release and migration

Goal:
- publish stable packages and migration guidance

Deliverables:
- versioned release docs
- migration scripts/checklists

Validation gate:
- release checklist complete
- rollback plan documented
