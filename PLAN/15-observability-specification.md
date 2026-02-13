# Observability Specification

## Purpose

This document specifies the observability model for ability-control, including structured logging, metrics, tracing, correlation ID generation, and example log entries for key events.

## Related documents

- [04-reliability-and-safety.md](./04-reliability-and-safety.md) - Observability requirements
- [11-interface-specifications.md](./11-interface-specifications.md) - Core interfaces
- [14-state-machine-specification.md](./14-state-machine-specification.md) - State transition events

---

## Observability Pillars

The ability-control system implements three pillars of observability:

1. **Logs:** Structured event records with context
2. **Metrics:** Quantitative measurements of system behavior
3. **Traces:** Distributed request flow tracking

---

## Structured Logging

### Log Entry JSON Schema

All log entries must conform to this schema:

```typescript
interface StructuredLogEntry {
  /** Log timestamp (ISO 8601) */
  timestamp: string;
  
  /** Log level */
  level: 'debug' | 'info' | 'warn' | 'error' | 'fatal';
  
  /** Event type (dot-notation) */
  eventType: string;
  
  /** Correlation ID for request tracing */
  correlationId: string;
  
  /** Session ID */
  sessionId?: string;
  
  /** Workflow ID */
  workflowId?: string;
  
  /** Step ID */
  stepId?: string;
  
  /** Ability ID */
  abilityId?: string;
  
  /** Ability version */
  abilityVersion?: string;
  
  /** Event message */
  message: string;
  
  /** Event duration in milliseconds (for operations) */
  durationMs?: number;
  
  /** Additional event data */
  data?: Record<string, unknown>;
  
  /** Error details (for error-level logs) */
  error?: {
    type: string;
    message: string;
    stack?: string;
    code?: string;
  };
  
  /** Component/module that emitted the log */
  component: string;
  
  /** Platform: 'opencode' | 'claude' | 'core' */
  platform: string;
  
  /** Environment: 'development' | 'production' | 'test' */
  environment: string;
}
```

### Zod Schema

```typescript
import { z } from 'zod';

export const StructuredLogEntrySchema = z.object({
  timestamp: z.string().datetime(),
  level: z.enum(['debug', 'info', 'warn', 'error', 'fatal']),
  eventType: z.string(),
  correlationId: z.string(),
  sessionId: z.string().optional(),
  workflowId: z.string().optional(),
  stepId: z.string().optional(),
  abilityId: z.string().optional(),
  abilityVersion: z.string().optional(),
  message: z.string(),
  durationMs: z.number().nonnegative().optional(),
  data: z.record(z.unknown()).optional(),
  error: z.object({
    type: z.string(),
    message: z.string(),
    stack: z.string().optional(),
    code: z.string().optional(),
  }).optional(),
  component: z.string(),
  platform: z.string(),
  environment: z.string(),
});
```

---

## Log Levels

### debug

**When to use:**
- Internal state changes
- Cache hits/misses
- Pattern matching details
- Detailed execution flow

**Example:**
```json
{
  "timestamp": "2026-02-13T10:00:00.123Z",
  "level": "debug",
  "eventType": "trigger.pattern.evaluated",
  "correlationId": "abc-123",
  "message": "Evaluated keyword pattern 'write tests' with score 0.9",
  "data": {
    "pattern": "write tests",
    "patternType": "keyword",
    "score": 0.9
  },
  "component": "trigger-matcher",
  "platform": "core",
  "environment": "development"
}
```

---

### info

**When to use:**
- Workflow lifecycle events (start, complete)
- Step transitions
- Policy decisions
- Successful operations

**Example:**
```json
{
  "timestamp": "2026-02-13T10:00:01.456Z",
  "level": "info",
  "eventType": "workflow.started",
  "correlationId": "abc-123",
  "sessionId": "session-456",
  "workflowId": "workflow-789",
  "abilityId": "testing-assistant",
  "abilityVersion": "1.0.0",
  "message": "Workflow started: testing-assistant v1.0.0",
  "data": {
    "mode": "flexible",
    "stepCount": 4,
    "estimatedDurationMs": 120000
  },
  "component": "workflow-executor",
  "platform": "core",
  "environment": "production"
}
```

---

### warn

**When to use:**
- Recoverable errors
- Policy warnings (non-blocking)
- Performance degradation
- Deprecated features

**Example:**
```json
{
  "timestamp": "2026-02-13T10:00:05.789Z",
  "level": "warn",
  "eventType": "policy.warning",
  "correlationId": "abc-123",
  "workflowId": "workflow-789",
  "stepId": "implement",
  "message": "Action uses deprecated tool 'legacy_write'",
  "data": {
    "tool": "legacy_write",
    "replacement": "mcp_write",
    "deprecatedSince": "1.5.0"
  },
  "component": "policy-engine",
  "platform": "core",
  "environment": "production"
}
```

---

### error

**When to use:**
- Step execution failures
- Policy violations (blocking)
- Validation errors
- Retry exhaustion

**Example:**
```json
{
  "timestamp": "2026-02-13T10:00:10.012Z",
  "level": "error",
  "eventType": "step.failed",
  "correlationId": "abc-123",
  "workflowId": "workflow-789",
  "stepId": "verify",
  "abilityId": "testing-assistant",
  "message": "Step 'verify' failed after 2 retry attempts",
  "durationMs": 5000,
  "error": {
    "type": "EXECUTION_ERROR",
    "message": "Command 'npm test' exited with code 1",
    "code": "ERR_COMMAND_FAILED"
  },
  "data": {
    "retryAttempts": 2,
    "maxRetries": 2,
    "command": "npm test",
    "exitCode": 1
  },
  "component": "action-gateway",
  "platform": "opencode",
  "environment": "production"
}
```

---

### fatal

**When to use:**
- Unrecoverable system errors
- Critical resource failures
- Data corruption
- System shutdown due to error

**Example:**
```json
{
  "timestamp": "2026-02-13T10:00:15.345Z",
  "level": "fatal",
  "eventType": "state.corruption.detected",
  "correlationId": "abc-123",
  "workflowId": "workflow-789",
  "message": "Workflow state checksum mismatch - possible corruption",
  "error": {
    "type": "STATE_CORRUPTION",
    "message": "Event log checksum does not match stored checksum",
    "code": "ERR_STATE_CORRUPTION"
  },
  "data": {
    "expectedChecksum": "sha256:abc123...",
    "actualChecksum": "sha256:def456...",
    "eventCount": 42
  },
  "component": "state-store",
  "platform": "core",
  "environment": "production"
}
```

---

## Event Type Naming Convention

Use dot-notation with hierarchical structure:

```
<domain>.<entity>.<action>
```

**Examples:**
- `workflow.started`
- `workflow.completed`
- `workflow.failed`
- `step.started`
- `step.completed`
- `step.failed`
- `trigger.matched`
- `trigger.pattern.evaluated`
- `policy.evaluated`
- `policy.violation`
- `context.resolved`
- `context.file.loaded`
- `state.updated`
- `state.corruption.detected`
- `mcp.tool.called`
- `mcp.tool.response`

---

## Metrics

### Metric Naming Convention

Use snake_case with namespace prefix:

```
ability.<category>.<metric_name>
```

**Examples:**
- `ability.workflow.duration_ms`
- `ability.workflow.success_rate`
- `ability.step.failure_rate`
- `ability.trigger.match.duration_ms`
- `ability.policy.violation_count`

---

### Metric Catalog

| Metric Name | Type | Description | Labels |
|-------------|------|-------------|--------|
| `ability.workflow.duration_ms` | Histogram | Workflow execution duration | `ability_id`, `mode`, `status` |
| `ability.workflow.success_rate` | Gauge | Percentage of successful workflows | `ability_id`, `mode` |
| `ability.workflow.count` | Counter | Total workflows started | `ability_id`, `mode` |
| `ability.step.duration_ms` | Histogram | Step execution duration | `ability_id`, `step_id`, `status` |
| `ability.step.failure_rate` | Gauge | Percentage of failed steps | `ability_id`, `step_id` |
| `ability.step.retry_count` | Counter | Total step retry attempts | `ability_id`, `step_id` |
| `ability.step.timeout_count` | Counter | Total step timeouts | `ability_id`, `step_id` |
| `ability.policy.evaluation_duration_ms` | Histogram | Policy evaluation duration | `ability_id`, `decision` |
| `ability.policy.violation_count` | Counter | Total policy violations | `ability_id`, `violation_type` |
| `ability.rollback.count` | Counter | Total rollback executions | `ability_id`, `step_id`, `status` |
| `ability.trigger.match.duration_ms` | Histogram | Trigger matching duration | `ability_count` |
| `ability.context.resolution_duration_ms` | Histogram | Context resolution duration | `ability_id` |
| `ability.context.token_count` | Histogram | Context token count | `ability_id` |
| `ability.state.operation_duration_ms` | Histogram | State operation duration | `operation` |
| `ability.state.lock_wait_duration_ms` | Histogram | Lock acquisition wait time | - |
| `ability.state.lock_timeout_count` | Counter | Lock acquisition timeouts | - |
| `ability.mcp.tool_call_duration_ms` | Histogram | MCP tool call duration | `tool_name`, `status` |
| `ability.memory.heap_used_bytes` | Gauge | Heap memory usage | `component` |

---

### Metric Collection

Use Prometheus-compatible format with labels:

```typescript
// Example: Record workflow duration
metrics.recordHistogram(
  'ability.workflow.duration_ms',
  durationMs,
  {
    ability_id: 'testing-assistant',
    mode: 'flexible',
    status: 'completed',
  }
);

// Example: Increment policy violation counter
metrics.incrementCounter(
  'ability.policy.violation_count',
  {
    ability_id: 'testing-assistant',
    violation_type: 'out_of_order',
  }
);

// Example: Set success rate gauge
metrics.setGauge(
  'ability.workflow.success_rate',
  0.95,
  {
    ability_id: 'testing-assistant',
    mode: 'flexible',
  }
);
```

---

## Distributed Tracing

### Trace Span Structure

Ability-control uses OpenTelemetry-compatible distributed tracing.

#### Span Attributes

```typescript
interface TraceSpan {
  /** Span ID (unique) */
  spanId: string;
  
  /** Parent span ID (if child span) */
  parentSpanId?: string;
  
  /** Trace ID (groups related spans) */
  traceId: string;
  
  /** Span name */
  name: string;
  
  /** Span kind */
  kind: 'internal' | 'server' | 'client';
  
  /** Start timestamp */
  startTime: number; // Unix timestamp in microseconds
  
  /** End timestamp */
  endTime: number; // Unix timestamp in microseconds
  
  /** Span attributes */
  attributes: {
    'ability.id'?: string;
    'ability.version'?: string;
    'workflow.id'?: string;
    'step.id'?: string;
    'session.id'?: string;
    'correlation.id'?: string;
    'component'?: string;
    'platform'?: string;
    [key: string]: unknown;
  };
  
  /** Span status */
  status: {
    code: 'ok' | 'error';
    message?: string;
  };
  
  /** Span events (logs within span) */
  events: Array<{
    name: string;
    timestamp: number;
    attributes: Record<string, unknown>;
  }>;
}
```

#### Trace Hierarchy

```
Trace: User Message → Workflow Completion
├─ Span: ability_detect
│  ├─ Span: pattern_evaluation (ability-1)
│  ├─ Span: pattern_evaluation (ability-2)
│  └─ Span: pattern_evaluation (ability-3)
├─ Span: context_resolution
│  ├─ Span: file_load (testing-guide.md)
│  └─ Span: policy_check
├─ Span: workflow_init
│  └─ Span: state_store.init_workflow
├─ Span: workflow_execution
│  ├─ Span: step_execution (analyze)
│  │  ├─ Span: policy_evaluation
│  │  ├─ Span: action_execution (read)
│  │  └─ Span: state_update
│  ├─ Span: step_execution (plan)
│  │  ├─ Span: policy_evaluation
│  │  ├─ Span: action_execution (analyze)
│  │  └─ Span: state_update
│  └─ Span: step_execution (implement)
│     ├─ Span: policy_evaluation
│     ├─ Span: action_execution (write)
│     └─ Span: state_update
└─ Span: workflow_complete
   └─ Span: state_store.complete_workflow
```

---

## Correlation ID Generation

Correlation IDs link related operations across distributed components.

### Generation Algorithm

```typescript
import { randomUUID } from 'crypto';

/**
 * Generate a correlation ID for a new request
 */
function generateCorrelationId(): string {
  return `cor_${Date.now()}_${randomUUID().substring(0, 8)}`;
}
```

**Format:** `cor_<timestamp>_<random>`

**Example:** `cor_1707825600000_a1b2c3d4`

---

### Correlation ID Propagation

Correlation IDs must be propagated through all system components:

1. **User Message → Plugin:** Generate correlation ID
2. **Plugin → MCP Server:** Include in tool call metadata
3. **MCP Server → Core:** Pass in function parameters
4. **Core → State Store:** Include in event records
5. **Logs/Metrics/Traces:** Include in all observability data

**Example Flow:**
```typescript
// 1. Plugin receives user message
const correlationId = generateCorrelationId();

// 2. Plugin calls MCP tool
await mcpClient.callTool('ability_detect', {
  message: 'write tests',
  _metadata: { correlationId },
});

// 3. MCP server propagates to core
const result = await abilityCore.detectAbilities(message, {
  correlationId,
});

// 4. Core logs with correlation ID
logger.info({
  correlationId,
  eventType: 'trigger.matched',
  message: 'Matched ability: testing-assistant',
});
```

---

## Example Log Entries

### 1. Workflow Started

```json
{
  "timestamp": "2026-02-13T10:00:00.000Z",
  "level": "info",
  "eventType": "workflow.started",
  "correlationId": "cor_1707825600000_a1b2c3d4",
  "sessionId": "session-456",
  "workflowId": "workflow-789",
  "abilityId": "testing-assistant",
  "abilityVersion": "1.0.0",
  "message": "Workflow started: testing-assistant v1.0.0",
  "data": {
    "mode": "flexible",
    "stepCount": 4,
    "estimatedDurationMs": 120000,
    "triggerMessage": "Write tests for calculator"
  },
  "component": "workflow-executor",
  "platform": "core",
  "environment": "production"
}
```

---

### 2. Step Started

```json
{
  "timestamp": "2026-02-13T10:00:01.000Z",
  "level": "info",
  "eventType": "step.started",
  "correlationId": "cor_1707825600000_a1b2c3d4",
  "sessionId": "session-456",
  "workflowId": "workflow-789",
  "stepId": "analyze",
  "abilityId": "testing-assistant",
  "message": "Step 'analyze' started",
  "data": {
    "stepName": "Analyze Code",
    "actionCount": 1,
    "timeoutMs": 30000
  },
  "component": "workflow-executor",
  "platform": "core",
  "environment": "production"
}
```

---

### 3. Policy Evaluated (Allow)

```json
{
  "timestamp": "2026-02-13T10:00:01.100Z",
  "level": "info",
  "eventType": "policy.evaluated",
  "correlationId": "cor_1707825600000_a1b2c3d4",
  "workflowId": "workflow-789",
  "stepId": "analyze",
  "message": "Policy evaluation: allow",
  "durationMs": 3,
  "data": {
    "decision": "allow",
    "actionType": "read",
    "violations": []
  },
  "component": "policy-engine",
  "platform": "core",
  "environment": "production"
}
```

---

### 4. Policy Violation (Deny)

```json
{
  "timestamp": "2026-02-13T10:00:02.500Z",
  "level": "error",
  "eventType": "policy.violation",
  "correlationId": "cor_1707825600000_a1b2c3d4",
  "workflowId": "workflow-789",
  "stepId": "implement",
  "message": "Policy violation: out_of_order",
  "durationMs": 2,
  "error": {
    "type": "POLICY_VIOLATION",
    "message": "Cannot execute step 'implement' before completing step 'plan'",
    "code": "ERR_OUT_OF_ORDER"
  },
  "data": {
    "decision": "deny",
    "violationType": "out_of_order",
    "expectedStep": "plan",
    "attemptedStep": "implement",
    "mode": "strict"
  },
  "component": "policy-engine",
  "platform": "core",
  "environment": "production"
}
```

---

### 5. Step Completed

```json
{
  "timestamp": "2026-02-13T10:00:15.000Z",
  "level": "info",
  "eventType": "step.completed",
  "correlationId": "cor_1707825600000_a1b2c3d4",
  "sessionId": "session-456",
  "workflowId": "workflow-789",
  "stepId": "analyze",
  "abilityId": "testing-assistant",
  "message": "Step 'analyze' completed successfully",
  "durationMs": 14000,
  "data": {
    "stepName": "Analyze Code",
    "retryAttempts": 0,
    "outputSummary": "Successfully read calculator.ts"
  },
  "component": "workflow-executor",
  "platform": "core",
  "environment": "production"
}
```

---

### 6. Step Timeout

```json
{
  "timestamp": "2026-02-13T10:01:00.000Z",
  "level": "error",
  "eventType": "step.timeout",
  "correlationId": "cor_1707825600000_a1b2c3d4",
  "workflowId": "workflow-789",
  "stepId": "verify",
  "message": "Step 'verify' exceeded timeout",
  "durationMs": 35000,
  "error": {
    "type": "TIMEOUT",
    "message": "Step execution exceeded 30000ms",
    "code": "ERR_TIMEOUT"
  },
  "data": {
    "timeoutMs": 30000,
    "actualDurationMs": 35000
  },
  "component": "workflow-executor",
  "platform": "core",
  "environment": "production"
}
```

---

### 7. Workflow Completed

```json
{
  "timestamp": "2026-02-13T10:02:00.000Z",
  "level": "info",
  "eventType": "workflow.completed",
  "correlationId": "cor_1707825600000_a1b2c3d4",
  "sessionId": "session-456",
  "workflowId": "workflow-789",
  "abilityId": "testing-assistant",
  "abilityVersion": "1.0.0",
  "message": "Workflow completed successfully",
  "durationMs": 120000,
  "data": {
    "totalSteps": 4,
    "completedSteps": 4,
    "failedSteps": 0,
    "retryCount": 1,
    "rollbackCount": 0
  },
  "component": "workflow-executor",
  "platform": "core",
  "environment": "production"
}
```

---

### 8. Workflow Failed

```json
{
  "timestamp": "2026-02-13T10:02:00.000Z",
  "level": "error",
  "eventType": "workflow.failed",
  "correlationId": "cor_1707825600000_a1b2c3d4",
  "sessionId": "session-456",
  "workflowId": "workflow-789",
  "abilityId": "testing-assistant",
  "abilityVersion": "1.0.0",
  "message": "Workflow failed at step 'verify'",
  "durationMs": 45000,
  "error": {
    "type": "EXECUTION_ERROR",
    "message": "Step 'verify' failed after 2 retry attempts",
    "code": "ERR_STEP_FAILED"
  },
  "data": {
    "totalSteps": 4,
    "completedSteps": 2,
    "failedSteps": 1,
    "failedStep": "verify",
    "retryCount": 2
  },
  "component": "workflow-executor",
  "platform": "core",
  "environment": "production"
}
```

---

### 9. Context Resolved

```json
{
  "timestamp": "2026-02-13T10:00:00.500Z",
  "level": "info",
  "eventType": "context.resolved",
  "correlationId": "cor_1707825600000_a1b2c3d4",
  "workflowId": "workflow-789",
  "abilityId": "testing-assistant",
  "message": "Context resolved successfully",
  "durationMs": 450,
  "data": {
    "filesLoaded": 1,
    "hintsCount": 2,
    "constraintsCount": 2,
    "totalTokens": 2000,
    "tokenBudget": 50000
  },
  "component": "context-resolver",
  "platform": "core",
  "environment": "production"
}
```

---

### 10. MCP Tool Called

```json
{
  "timestamp": "2026-02-13T10:00:00.100Z",
  "level": "info",
  "eventType": "mcp.tool.called",
  "correlationId": "cor_1707825600000_a1b2c3d4",
  "message": "MCP tool called: workflow_init",
  "data": {
    "toolName": "workflow_init",
    "params": {
      "abilityId": "testing-assistant",
      "abilityVersion": "1.0.0",
      "sessionId": "session-456"
    }
  },
  "component": "mcp-server",
  "platform": "claude",
  "environment": "production"
}
```

---

## Implementation Guidelines

### 1. Logger Interface

```typescript
interface Logger {
  debug(entry: Partial<StructuredLogEntry>): void;
  info(entry: Partial<StructuredLogEntry>): void;
  warn(entry: Partial<StructuredLogEntry>): void;
  error(entry: Partial<StructuredLogEntry>): void;
  fatal(entry: Partial<StructuredLogEntry>): void;
}
```

### 2. Metrics Interface

```typescript
interface Metrics {
  recordHistogram(name: string, value: number, labels?: Record<string, string>): void;
  incrementCounter(name: string, labels?: Record<string, string>, increment?: number): void;
  setGauge(name: string, value: number, labels?: Record<string, string>): void;
}
```

### 3. Tracer Interface

```typescript
interface Tracer {
  startSpan(name: string, options?: {
    parentSpanId?: string;
    attributes?: Record<string, unknown>;
  }): Span;
}

interface Span {
  end(): void;
  setAttribute(key: string, value: unknown): void;
  addEvent(name: string, attributes?: Record<string, unknown>): void;
  setStatus(code: 'ok' | 'error', message?: string): void;
}
```

---

## Testing Requirements

### Unit Tests
- Log entry schema validation
- Metric recording
- Span creation and attributes

### Integration Tests
- Correlation ID propagation across components
- Complete trace for workflow execution
- Log aggregation and querying

### Performance Tests
- Logging overhead < 1ms per entry
- Metric recording overhead < 0.5ms
- Trace span overhead < 0.1ms

---

## Validation Criteria

- [ ] All logs conform to structured schema
- [ ] All metrics use consistent naming convention
- [ ] Correlation IDs propagate through all components
- [ ] Traces capture complete workflow execution
- [ ] Example log entries match production format
