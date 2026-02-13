# Risk Register

## R1 - Platform parity drift

Description:
- OpenCode and Claude paths diverge over time and produce different workflow behavior.

Impact:
- High

Mitigation:
- enforce shared fixtures and parity tests in CI
- keep policy logic in core only, not adapter-specific

## R2 - Claude strict mode bypass

Description:
- strict ordering not enforced if Claude side relies on prompts instead of MCP policy checks.

Impact:
- High

Mitigation:
- require MCP guard checks for strict mode transitions
- fail closed if MCP unavailable

## R3 - Memory leaks in long sessions

Description:
- retained session maps/listeners/timers cause process growth.

Impact:
- High

Mitigation:
- bounded caches, TTL sweeps, explicit dispose patterns
- soak tests and heap monitoring

## R4 - State corruption under concurrency

Description:
- concurrent transitions cause lost updates or invalid state.

Impact:
- High

Mitigation:
- per-workflow locks, idempotency keys, optimistic version checks

## R5 - Version incompatibility (Claude plugin vs MCP)

Description:
- plugin and MCP protocol mismatch causes runtime failures.

Impact:
- High

Mitigation:
- startup compatibility handshake
- semver range checks and CI matrix enforcement

## R6 - Silent loader or policy failures

Description:
- errors are swallowed and behavior appears inconsistent.

Impact:
- Medium

Mitigation:
- no silent catch in critical paths
- structured logging and error classification

## R7 - Security gaps in context/tool handling

Description:
- secrets or denied paths accessed via weak validation.

Impact:
- High

Mitigation:
- deny-by-default path/tool policy
- redaction tests and policy fuzzing

## Risk review cadence

- update risks per phase completion
- weekly review during active implementation
- monthly review after v1 GA
