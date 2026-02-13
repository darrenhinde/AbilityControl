# Context, Actions, and State Flow

## Purpose

This document defines how context is loaded/passed, how actions are executed in order, and how state is tracked without drift.

## Context flow

### Context sources
- ability static context (`always`)
- conditional context (`when` predicates)
- runtime session context (active workflow, prior outcomes)
- platform environment context (cwd, repo metadata, host capabilities)

### Resolution order
1. Parse and validate ability.
2. Resolve static context.
3. Evaluate conditional context.
4. Apply policy constraints (redaction, path allow/deny, token limits).
5. Build final `ContextEnvelope`.

### Context envelope

Minimum fields:
- `abilityId`, `abilityVersion`
- `sessionId`, `workflowId`, `stepId`
- `mode` (`strict|flexible|suggestive`)
- `resolvedHints`
- `resolvedFiles`
- `resolvedConstraints`
- `capabilities`
- `provenance` (what source provided each piece)

## Action flow

### Ordered action lifecycle
1. `plan` - compute next valid step(s).
2. `authorize` - verify policy and tool constraints.
3. `execute` - run action through adapter gateway.
4. `verify` - evaluate postconditions/output contract.
5. `persist` - write immutable transition/event.
6. `advance` - move to next step or fail/rollback path.

### Step rules
- Each step has a deterministic identity and preconditions.
- In `strict` mode, only the next allowed step can run.
- In `flexible` mode, deviations require explicit policy decision and are logged.
- In `suggestive` mode, actions are advisory but still recorded.

## State model

### Workflow states
- `pending`
- `running`
- `blocked`
- `completed`
- `failed`
- `cancelled`

### Required state properties
- workflow metadata (id/version/mode)
- current step pointer
- completed/failed/skipped step sets
- execution metrics (duration, retries, timeout counts)
- event log pointer/checksum

### Persistence requirements
- idempotent writes for all mutating operations
- optimistic version checks for concurrent writes
- restart-safe recovery from last committed transition
- auditability of who/what advanced state

## Rollback model

- Rollback is policy-controlled per step.
- Execute in reverse completion order.
- Rollback failures are logged and surfaced but do not hide original failure cause.

## Drift prevention

- core validates attempted action against expected step state.
- out-of-order or disallowed actions return a typed policy violation.
- violations are counted and surfaced for diagnostics.
