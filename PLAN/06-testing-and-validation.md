# Testing and Validation Strategy

## Testing philosophy

- Test every phase before moving forward.
- Keep tests independent and deterministic.
- Use clear, descriptive test names.
- Cover success and failure paths.

## Test pyramid

### Unit tests

Scope:
- schema validation
- policy decisions
- transition rules
- context resolution logic

Pattern:
- use Arrange-Act-Assert
- mock external dependencies

### Integration tests

Scope:
- core + state interaction
- executor + context + policy interaction
- adapter translation boundaries

Pattern:
- Given-When-Then scenarios
- include timeout/retry/rollback paths

### End-to-end tests

Scope:
- OpenCode full workflow execution
- Claude plugin + MCP full workflow execution

Pattern:
- run shared fixture ability definitions
- verify expected order, decisions, and final state

## Parity tests

Goal:
- verify equivalent behavior across platforms for same fixture input

Checks:
- same matched ability
- same step order decisions in strict mode
- same policy block reasons for disallowed action
- equivalent completion/failure outcomes

## Reliability tests

- soak tests: long-running workflow sessions
- memory tests: steady-state heap profile under repeated workflows
- restart tests: crash + recovery of in-progress workflows
- concurrency tests: simultaneous session actions and lock correctness

## Security tests

- denied path access attempts
- secret redaction checks
- out-of-order strict-mode action attempts
- malformed input/schema fuzzing

## Quality gates by phase

- phase gate requires all phase tests pass and no critical regressions.
- no phase progression with known critical memory or policy defects.

## CI requirements

- run unit + integration on every PR
- run E2E/parity on protected branches
- run reliability/security suite nightly
- publish coverage and drift reports as artifacts
