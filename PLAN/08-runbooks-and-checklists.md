# Runbooks and Checklists

## New ability onboarding checklist

- Define purpose and expected outcome.
- Choose mode (`strict|flexible|suggestive`).
- Define triggers and confidence expectations.
- Define context sources and constraints.
- Define workflow steps with pre/postconditions.
- Define rollback/retry/timeout rules.
- Add tests for success and failure paths.

## Phase completion checklist

- Code merged with passing phase tests.
- Docs updated for contracts and behavior changes.
- Risk register updated for new known issues.
- No unresolved critical defects.
- Metrics/logs added for new behavior.

## Release checklist

- Validate package versions and changelogs.
- Run full CI matrix including parity/reliability/security.
- Verify Claude plugin <-> MCP compatibility checks pass.
- Publish release notes and migration guidance.
- Tag release and archive test reports.

## Incident runbook

### Symptom: workflow stuck in running state
- inspect state record and lock owner
- verify timer/cleanup worker health
- move to blocked with reason if orphaned
- allow operator continue/cancel command

### Symptom: out-of-order actions not blocked in strict mode
- check policy mode on workflow
- check adapter policy hook registration
- check MCP connectivity and version compatibility
- run strict-mode conformance test suite

### Symptom: memory growth over time
- inspect active cache sizes and TTL sweeper logs
- inspect event listener count and timer registry
- run memory regression scenario and capture heap snapshot
- patch leak source and add guard test

## Operational SLOs (initial)

- strict mode policy check success path p95 < 150ms
- workflow state write success rate >= 99.9%
- zero silent failures in policy/state subsystems
- memory growth rate stable under 24h soak test
