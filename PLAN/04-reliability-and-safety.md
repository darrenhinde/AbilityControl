# Reliability, Safety, and Leak Prevention

## Reliability goals

- Deterministic behavior for the same inputs and policy.
- No silent failure paths.
- Safe recovery after crashes/restarts.
- Controlled resource usage over long sessions.

## Memory leak prevention requirements

- No unbounded in-memory maps keyed by session/workflow without TTL.
- Use cache policies (LRU + TTL + max entries).
- All timers must have lifecycle ownership and explicit cleanup.
- All listeners/hooks must be unregisterable and removed on teardown.
- No retention of full tool outputs in memory by default; persist pointers or summaries.

## Concurrency controls

- Per-workflow lock before mutating state.
- Idempotency key on start/step-complete/fail transitions.
- Versioned writes to avoid lost updates.
- Retry policy with bounded attempts and exponential backoff.

## Safety controls

- Policy layer validates tool usage, path boundaries, and step sequencing.
- Secret protection on context file loading and tool I/O.
- Fail-closed behavior in strict mode when policy checks cannot run.
- Role/capability checks for privileged actions.

## Observability model

- Structured logs with correlation IDs:
  - `sessionId`, `workflowId`, `stepId`, `eventType`, `durationMs`, `decision`
- Metrics:
  - workflow success rate
  - step failure rate
  - timeout rate
  - rollback count
  - memory footprint by component
- Traces:
  - action timeline per workflow
  - policy decision trace for blocked actions

## Failure handling policy

- Report root cause with category: validation, policy, execution, timeout, persistence.
- Preserve original error and stack where available.
- Never auto-heal state transitions without explicit policy.
- Keep failed workflows queryable for debugging.

## Shutdown and recovery

- Graceful shutdown flushes pending state writes.
- On startup, recover workflows with `running` state as `blocked` + recovery reason.
- Provide recovery command/API to continue or cancel safely.
