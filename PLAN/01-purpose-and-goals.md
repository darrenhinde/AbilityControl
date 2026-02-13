# Purpose, Constraints, and Flexibility

## Purpose

Ability Control provides intent-driven orchestration for AI coding workflows.

Core outcomes:
- detect user intent from messages
- inject relevant context in a controlled way
- execute actions in ordered workflow steps when needed
- track progress/state safely across sessions

## Fundamental requirements

- Same conceptual ability model across OpenCode and Claude Code.
- Ordered execution support for strict workflows.
- Extensible enough to support flexible and suggestive workflows.
- Host-specific integration details must be isolated from core logic.

## Constraints

### Product constraints
- Must support custom abilities from local files and package distribution.
- Must support context files, constraints, and tool guidance.
- Must keep clear audit trails for action and step decisions.

### Technical constraints
- OpenCode and Claude have different plugin runtime models.
- Claude strict orchestration requires MCP-backed enforcement, not prompt-only behavior.
- State must be resilient to process restarts and partial failures.

### Operational constraints
- No memory leak patterns: no unbounded maps/listeners/timers.
- No hidden global state for session-specific execution.
- Bounded context payloads and explicit redaction policies.

## Flexibility model

All abilities must declare one behavior mode:

- `strict`
  - step order is enforced
  - out-of-order actions are blocked
  - postconditions required for step completion

- `flexible`
  - preferred order with policy-driven exceptions
  - deviations are logged and scored
  - continuation requires explicit policy check

- `suggestive`
  - advisory guidance only
  - no hard blocking
  - still tracks intent and recommendations

## Design principles

- Keep business logic in shared core packages.
- Keep adapters thin and deterministic.
- Prefer pure functions and explicit dependencies.
- Persist state transitions as append-only events where possible.
- Validate at boundaries (input schema, policy rules, tool contracts).

## Non-goals (v1)

- Full autonomous planning with nested subagent trees.
- Cross-tenant cloud control plane.
- Marketplace distribution automation.
