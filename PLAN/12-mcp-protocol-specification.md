# MCP Protocol Specification

## Purpose

This document specifies the Model Context Protocol (MCP) server implementation for ability-control, including the complete tool catalog, request/response schemas, error handling, and protocol negotiation.

The MCP server is the enforcement mechanism for Claude Code plugin integration, enabling strict mode workflow orchestration through structured tool calls.

## Related documents

- [02-architecture-and-packages.md](./02-architecture-and-packages.md) - Package structure
- [11-interface-specifications.md](./11-interface-specifications.md) - Core type definitions
- [14-state-machine-specification.md](./14-state-machine-specification.md) - State transition requirements

## External references

- MCP Specification: https://modelcontextprotocol.io/
- Claude Code MCP Integration: https://code.claude.com/docs/en/plugins/mcp

---

## MCP Server Overview

The `ability-mcp-server` package exposes workflow orchestration capabilities through MCP tools that the Claude plugin can call.

**Key responsibilities:**
- Ability detection and matching
- Workflow initialization and planning
- Step execution authorization
- State tracking and persistence
- Policy enforcement for strict mode

---

## Protocol Version

**Current version:** `1.0.0`

**Compatibility:**
- Minimum supported client version: `1.0.0`
- Maximum supported client version: `1.x.x`

**Version negotiation:**
The server must implement the MCP `initialize` handshake to negotiate protocol version and capabilities.

---

## Startup Handshake Sequence

### 1. Initialize Request (Client → Server)

```typescript
interface InitializeRequest {
  jsonrpc: '2.0';
  method: 'initialize';
  params: {
    protocolVersion: string;
    capabilities: {
      experimental?: Record<string, unknown>;
    };
    clientInfo: {
      name: string;
      version: string;
    };
  };
  id: string | number;
}
```

**Example:**
```json
{
  "jsonrpc": "2.0",
  "method": "initialize",
  "params": {
    "protocolVersion": "1.0.0",
    "capabilities": {},
    "clientInfo": {
      "name": "@ability-control/claude-plugin",
      "version": "1.0.0"
    }
  },
  "id": 1
}
```

### 2. Initialize Response (Server → Client)

```typescript
interface InitializeResponse {
  jsonrpc: '2.0';
  result: {
    protocolVersion: string;
    capabilities: {
      tools: {
        listChanged?: boolean;
      };
      experimental?: Record<string, unknown>;
    };
    serverInfo: {
      name: string;
      version: string;
    };
  };
  id: string | number;
}
```

**Example:**
```json
{
  "jsonrpc": "2.0",
  "result": {
    "protocolVersion": "1.0.0",
    "capabilities": {
      "tools": {
        "listChanged": false
      }
    },
    "serverInfo": {
      "name": "@ability-control/mcp-server",
      "version": "1.0.0"
    }
  },
  "id": 1
}
```

### 3. Initialized Notification (Client → Server)

```typescript
interface InitializedNotification {
  jsonrpc: '2.0';
  method: 'initialized';
  params?: Record<string, never>;
}
```

**Example:**
```json
{
  "jsonrpc": "2.0",
  "method": "initialized"
}
```

### Version Compatibility Check

The server must validate that the client's protocol version is compatible:

```typescript
function isVersionCompatible(clientVersion: string, serverVersion: string): boolean {
  const clientSemver = parseSemver(clientVersion);
  const serverSemver = parseSemver(serverVersion);
  
  // Major version must match
  if (clientSemver.major !== serverSemver.major) {
    return false;
  }
  
  // Client minor version must be <= server minor version
  if (clientSemver.minor > serverSemver.minor) {
    return false;
  }
  
  return true;
}
```

If versions are incompatible, the server must return an error:

```json
{
  "jsonrpc": "2.0",
  "error": {
    "code": -32602,
    "message": "Protocol version mismatch",
    "data": {
      "clientVersion": "2.0.0",
      "serverVersion": "1.0.0",
      "reason": "Major version mismatch. Please upgrade the MCP server."
    }
  },
  "id": 1
}
```

---

## MCP Tool Catalog

The server exposes the following tools through the MCP `tools/list` method.

### Tool List Request

```json
{
  "jsonrpc": "2.0",
  "method": "tools/list",
  "id": 2
}
```

### Tool List Response

```json
{
  "jsonrpc": "2.0",
  "result": {
    "tools": [
      {
        "name": "ability_detect",
        "description": "Detect and match abilities based on user message",
        "inputSchema": { ... }
      },
      {
        "name": "ability_get_context",
        "description": "Get resolved context for an ability",
        "inputSchema": { ... }
      },
      {
        "name": "workflow_init",
        "description": "Initialize a new workflow execution",
        "inputSchema": { ... }
      },
      {
        "name": "workflow_get_state",
        "description": "Get current workflow execution state",
        "inputSchema": { ... }
      },
      {
        "name": "workflow_get_next_step",
        "description": "Get the next allowed step in strict mode",
        "inputSchema": { ... }
      },
      {
        "name": "workflow_authorize_action",
        "description": "Authorize an action before execution",
        "inputSchema": { ... }
      },
      {
        "name": "workflow_record_step",
        "description": "Record step execution result",
        "inputSchema": { ... }
      },
      {
        "name": "workflow_complete",
        "description": "Mark workflow as completed",
        "inputSchema": { ... }
      },
      {
        "name": "workflow_fail",
        "description": "Mark workflow as failed with error details",
        "inputSchema": { ... }
      },
      {
        "name": "workflow_cancel",
        "description": "Cancel a running workflow",
        "inputSchema": { ... }
      }
    ]
  },
  "id": 2
}
```

---

## Tool Specifications

### 1. ability_detect

**Purpose:** Match user message against registered abilities and return candidates with confidence scores.

#### Input Schema

```typescript
interface AbilityDetectInput {
  /** User message to match */
  message: string;
  /** Optional session context */
  sessionContext?: {
    cwd?: string;
    recentFiles?: string[];
    recentTopics?: string[];
  };
  /** Maximum number of candidates to return */
  maxCandidates?: number;
  /** Minimum confidence threshold (0-1) */
  minConfidence?: number;
}
```

**JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "message": {
      "type": "string",
      "description": "User message to match against ability triggers"
    },
    "sessionContext": {
      "type": "object",
      "properties": {
        "cwd": { "type": "string" },
        "recentFiles": { "type": "array", "items": { "type": "string" } },
        "recentTopics": { "type": "array", "items": { "type": "string" } }
      }
    },
    "maxCandidates": {
      "type": "number",
      "default": 5,
      "minimum": 1,
      "maximum": 20
    },
    "minConfidence": {
      "type": "number",
      "default": 0.3,
      "minimum": 0,
      "maximum": 1
    }
  },
  "required": ["message"]
}
```

#### Response Schema

```typescript
interface AbilityDetectResponse {
  /** Matched ability candidates */
  candidates: Array<{
    abilityId: string;
    abilityVersion: string;
    name: string;
    description: string;
    confidenceScore: number;
    matchedTriggers: Array<{
      type: string;
      pattern: string;
      weight: number;
    }>;
    mode: 'strict' | 'flexible' | 'suggestive';
  }>;
  /** Detection metadata */
  metadata: {
    totalAbilities: number;
    evaluationDurationMs: number;
  };
}
```

**Example Request:**
```json
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "params": {
    "name": "ability_detect",
    "arguments": {
      "message": "Write tests for the calculator module",
      "sessionContext": {
        "cwd": "/Users/dev/project"
      },
      "maxCandidates": 3,
      "minConfidence": 0.5
    }
  },
  "id": 3
}
```

**Example Response:**
```json
{
  "jsonrpc": "2.0",
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"candidates\":[{\"abilityId\":\"testing-assistant\",\"abilityVersion\":\"1.0.0\",\"name\":\"Testing Assistant\",\"description\":\"Helps write tests following best practices\",\"confidenceScore\":0.92,\"matchedTriggers\":[{\"type\":\"keyword\",\"pattern\":\"write tests\",\"weight\":0.9}],\"mode\":\"flexible\"}],\"metadata\":{\"totalAbilities\":50,\"evaluationDurationMs\":8}}"
      }
    ],
    "isError": false
  },
  "id": 3
}
```

---

### 2. ability_get_context

**Purpose:** Resolve and return the complete context envelope for an ability.

#### Input Schema

```typescript
interface AbilityGetContextInput {
  /** Ability ID */
  abilityId: string;
  /** Ability version */
  abilityVersion: string;
  /** Session ID */
  sessionId: string;
  /** Environment context */
  environment: {
    cwd: string;
    isGitRepo: boolean;
    platform: string;
  };
}
```

**JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "abilityId": { "type": "string" },
    "abilityVersion": { "type": "string" },
    "sessionId": { "type": "string" },
    "environment": {
      "type": "object",
      "properties": {
        "cwd": { "type": "string" },
        "isGitRepo": { "type": "boolean" },
        "platform": { "type": "string" }
      },
      "required": ["cwd", "isGitRepo", "platform"]
    }
  },
  "required": ["abilityId", "abilityVersion", "sessionId", "environment"]
}
```

#### Response Schema

```typescript
interface AbilityGetContextResponse {
  /** Resolved context envelope (see ContextEnvelope in 11-interface-specifications.md) */
  context: ContextEnvelope;
}
```

---

### 3. workflow_init

**Purpose:** Initialize a new workflow execution and return the workflow plan.

#### Input Schema

```typescript
interface WorkflowInitInput {
  /** Ability ID */
  abilityId: string;
  /** Ability version */
  abilityVersion: string;
  /** Session ID */
  sessionId: string;
  /** Trigger message */
  triggerMessage: string;
  /** Confidence score from detection */
  confidenceScore: number;
  /** User ID (optional) */
  userId?: string;
  /** Idempotency key */
  idempotencyKey: string;
}
```

**JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "abilityId": { "type": "string" },
    "abilityVersion": { "type": "string" },
    "sessionId": { "type": "string" },
    "triggerMessage": { "type": "string" },
    "confidenceScore": { "type": "number", "minimum": 0, "maximum": 1 },
    "userId": { "type": "string" },
    "idempotencyKey": { "type": "string" }
  },
  "required": ["abilityId", "abilityVersion", "sessionId", "triggerMessage", "confidenceScore", "idempotencyKey"]
}
```

#### Response Schema

```typescript
interface WorkflowInitResponse {
  /** Workflow ID (UUID) */
  workflowId: string;
  /** Workflow plan */
  plan: WorkflowPlan;
  /** Workflow metadata */
  metadata: WorkflowExecutionMetadata;
}
```

**Example Response:**
```json
{
  "jsonrpc": "2.0",
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"workflowId\":\"550e8400-e29b-41d4-a716-446655440000\",\"plan\":{...},\"metadata\":{...}}"
      }
    ],
    "isError": false
  },
  "id": 4
}
```

---

### 4. workflow_get_state

**Purpose:** Get the current execution state of a workflow.

#### Input Schema

```typescript
interface WorkflowGetStateInput {
  /** Workflow ID */
  workflowId: string;
}
```

**JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "workflowId": { "type": "string" }
  },
  "required": ["workflowId"]
}
```

#### Response Schema

```typescript
interface WorkflowGetStateResponse {
  /** Workflow metadata */
  metadata: WorkflowExecutionMetadata;
  /** State transition history */
  history?: StateTransitionEvent[];
}
```

---

### 5. workflow_get_next_step

**Purpose:** Get the next allowed step in strict mode (used for enforcement).

#### Input Schema

```typescript
interface WorkflowGetNextStepInput {
  /** Workflow ID */
  workflowId: string;
}
```

**JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "workflowId": { "type": "string" }
  },
  "required": ["workflowId"]
}
```

#### Response Schema

```typescript
interface WorkflowGetNextStepResponse {
  /** Next step details (null if workflow complete) */
  nextStep: {
    stepId: string;
    name: string;
    description: string;
    allowedActions: string[];
    preconditions: string[];
    timeoutMs: number;
  } | null;
  /** Current state */
  currentState: WorkflowState;
}
```

**Example Response (Strict Mode):**
```json
{
  "jsonrpc": "2.0",
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"nextStep\":{\"stepId\":\"plan\",\"name\":\"Plan Tests\",\"description\":\"Identify test cases and strategy\",\"allowedActions\":[\"analyze\"],\"preconditions\":[\"code_read\"],\"timeoutMs\":30000},\"currentState\":\"running\"}"
      }
    ],
    "isError": false
  },
  "id": 5
}
```

---

### 6. workflow_authorize_action

**Purpose:** Authorize an action before execution (policy enforcement).

#### Input Schema

```typescript
interface WorkflowAuthorizeActionInput {
  /** Workflow ID */
  workflowId: string;
  /** Step ID */
  stepId: string;
  /** Action to authorize */
  action: {
    type: string;
    description: string;
    params: Record<string, unknown>;
  };
  /** Correlation ID for tracing */
  correlationId: string;
}
```

**JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "workflowId": { "type": "string" },
    "stepId": { "type": "string" },
    "action": {
      "type": "object",
      "properties": {
        "type": { "type": "string" },
        "description": { "type": "string" },
        "params": { "type": "object" }
      },
      "required": ["type", "description", "params"]
    },
    "correlationId": { "type": "string" }
  },
  "required": ["workflowId", "stepId", "action", "correlationId"]
}
```

#### Response Schema

```typescript
interface WorkflowAuthorizeActionResponse {
  /** Policy decision */
  decision: 'allow' | 'deny' | 'warn';
  /** Policy violations (if any) */
  violations: Array<{
    type: string;
    severity: 'error' | 'warning' | 'info';
    message: string;
    ruleId: string;
  }>;
  /** Evaluation metadata */
  metadata: {
    evaluationDurationMs: number;
  };
}
```

**Example Response (Blocked):**
```json
{
  "jsonrpc": "2.0",
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"decision\":\"deny\",\"violations\":[{\"type\":\"out_of_order\",\"severity\":\"error\",\"message\":\"Cannot execute step 'implement' before completing step 'plan'\",\"ruleId\":\"strict_ordering\"}],\"metadata\":{\"evaluationDurationMs\":3}}"
      }
    ],
    "isError": false
  },
  "id": 6
}
```

---

### 7. workflow_record_step

**Purpose:** Record the result of a step execution.

#### Input Schema

```typescript
interface WorkflowRecordStepInput {
  /** Workflow ID */
  workflowId: string;
  /** Step execution result */
  stepResult: {
    stepId: string;
    status: 'completed' | 'failed' | 'skipped';
    startedAt: string; // ISO 8601
    completedAt: string; // ISO 8601
    durationMs: number;
    retryAttempts: number;
    error?: {
      type: string;
      message: string;
      stack?: string;
    };
    outputSummary?: string;
  };
  /** Idempotency key */
  idempotencyKey: string;
}
```

**JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "workflowId": { "type": "string" },
    "stepResult": {
      "type": "object",
      "properties": {
        "stepId": { "type": "string" },
        "status": { "type": "string", "enum": ["completed", "failed", "skipped"] },
        "startedAt": { "type": "string", "format": "date-time" },
        "completedAt": { "type": "string", "format": "date-time" },
        "durationMs": { "type": "number" },
        "retryAttempts": { "type": "number" },
        "error": {
          "type": "object",
          "properties": {
            "type": { "type": "string" },
            "message": { "type": "string" },
            "stack": { "type": "string" }
          }
        },
        "outputSummary": { "type": "string" }
      },
      "required": ["stepId", "status", "startedAt", "completedAt", "durationMs", "retryAttempts"]
    },
    "idempotencyKey": { "type": "string" }
  },
  "required": ["workflowId", "stepResult", "idempotencyKey"]
}
```

#### Response Schema

```typescript
interface WorkflowRecordStepResponse {
  /** Updated workflow metadata */
  metadata: WorkflowExecutionMetadata;
  /** Success flag */
  success: boolean;
}
```

---

### 8. workflow_complete

**Purpose:** Mark a workflow as successfully completed.

#### Input Schema

```typescript
interface WorkflowCompleteInput {
  /** Workflow ID */
  workflowId: string;
  /** Completion summary */
  summary?: string;
  /** Idempotency key */
  idempotencyKey: string;
}
```

**JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "workflowId": { "type": "string" },
    "summary": { "type": "string" },
    "idempotencyKey": { "type": "string" }
  },
  "required": ["workflowId", "idempotencyKey"]
}
```

#### Response Schema

```typescript
interface WorkflowCompleteResponse {
  /** Final workflow metadata */
  metadata: WorkflowExecutionMetadata;
  /** Success flag */
  success: boolean;
}
```

---

### 9. workflow_fail

**Purpose:** Mark a workflow as failed with error details.

#### Input Schema

```typescript
interface WorkflowFailInput {
  /** Workflow ID */
  workflowId: string;
  /** Error details */
  error: {
    type: string;
    message: string;
    stack?: string;
  };
  /** Step ID where failure occurred */
  failedStepId?: string;
  /** Idempotency key */
  idempotencyKey: string;
}
```

**JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "workflowId": { "type": "string" },
    "error": {
      "type": "object",
      "properties": {
        "type": { "type": "string" },
        "message": { "type": "string" },
        "stack": { "type": "string" }
      },
      "required": ["type", "message"]
    },
    "failedStepId": { "type": "string" },
    "idempotencyKey": { "type": "string" }
  },
  "required": ["workflowId", "error", "idempotencyKey"]
}
```

#### Response Schema

```typescript
interface WorkflowFailResponse {
  /** Final workflow metadata */
  metadata: WorkflowExecutionMetadata;
  /** Success flag */
  success: boolean;
}
```

---

### 10. workflow_cancel

**Purpose:** Cancel a running workflow.

#### Input Schema

```typescript
interface WorkflowCancelInput {
  /** Workflow ID */
  workflowId: string;
  /** Cancellation reason */
  reason: string;
  /** Idempotency key */
  idempotencyKey: string;
}
```

**JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "workflowId": { "type": "string" },
    "reason": { "type": "string" },
    "idempotencyKey": { "type": "string" }
  },
  "required": ["workflowId", "reason", "idempotencyKey"]
}
```

#### Response Schema

```typescript
interface WorkflowCancelResponse {
  /** Final workflow metadata */
  metadata: WorkflowExecutionMetadata;
  /** Success flag */
  success: boolean;
}
```

---

## Error Response Formats

All MCP tool calls follow standard JSON-RPC 2.0 error response format.

### Error Code Registry

| Code | Name | Description |
|------|------|-------------|
| -32700 | Parse Error | Invalid JSON was received |
| -32600 | Invalid Request | The JSON sent is not a valid Request object |
| -32601 | Method Not Found | The method does not exist or is not available |
| -32602 | Invalid Params | Invalid method parameter(s) |
| -32603 | Internal Error | Internal JSON-RPC error |
| -32000 | Ability Not Found | The specified ability does not exist |
| -32001 | Workflow Not Found | The specified workflow does not exist |
| -32002 | Policy Violation | Action blocked by policy |
| -32003 | State Transition Error | Invalid state transition |
| -32004 | Version Mismatch | Incompatible protocol or ability version |
| -32005 | Lock Acquisition Failed | Could not acquire workflow lock |
| -32006 | Idempotency Violation | Duplicate request with different parameters |
| -32007 | Validation Error | Input validation failed |

### Error Response Schema

```typescript
interface ErrorResponse {
  jsonrpc: '2.0';
  error: {
    code: number;
    message: string;
    data?: {
      type?: string;
      details?: Record<string, unknown>;
      retryable?: boolean;
    };
  };
  id: string | number | null;
}
```

### Example Error Responses

**Ability Not Found:**
```json
{
  "jsonrpc": "2.0",
  "error": {
    "code": -32000,
    "message": "Ability not found",
    "data": {
      "type": "ability_not_found",
      "details": {
        "abilityId": "unknown-ability",
        "abilityVersion": "1.0.0"
      },
      "retryable": false
    }
  },
  "id": 7
}
```

**Policy Violation (Strict Mode Blocking):**
```json
{
  "jsonrpc": "2.0",
  "error": {
    "code": -32002,
    "message": "Policy violation: action blocked",
    "data": {
      "type": "policy_violation",
      "details": {
        "workflowId": "550e8400-e29b-41d4-a716-446655440000",
        "stepId": "implement",
        "violation": "out_of_order",
        "expectedStep": "plan",
        "attemptedStep": "implement"
      },
      "retryable": false
    }
  },
  "id": 8
}
```

**Lock Acquisition Failed:**
```json
{
  "jsonrpc": "2.0",
  "error": {
    "code": -32005,
    "message": "Could not acquire workflow lock",
    "data": {
      "type": "lock_acquisition_failed",
      "details": {
        "workflowId": "550e8400-e29b-41d4-a716-446655440000",
        "lockHeldBy": "session-xyz",
        "ttlMs": 30000
      },
      "retryable": true
    }
  },
  "id": 9
}
```

---

## Strict Mode Blocking Mechanism

In **strict mode**, the MCP server enforces ordered workflow execution by blocking out-of-order actions.

### Enforcement Flow

1. **Client requests action authorization** via `workflow_authorize_action`
2. **Server checks workflow state**:
   - Get current step pointer from `StateStore`
   - Compare requested step with expected next step
3. **Server evaluates policy**:
   - If `stepId` matches expected step → `allow`
   - If `stepId` does not match → `deny` with `out_of_order` violation
4. **Client receives decision**:
   - `allow` → proceed with action execution
   - `deny` → surface error to user, do not execute

### Strict Mode Authorization Example

**Scenario:** Workflow is on step `plan`, but client attempts to execute step `implement`.

**Request:**
```json
{
  "jsonrpc": "2.0",
  "method": "tools/call",
  "params": {
    "name": "workflow_authorize_action",
    "arguments": {
      "workflowId": "550e8400-e29b-41d4-a716-446655440000",
      "stepId": "implement",
      "action": {
        "type": "write",
        "description": "Write test file",
        "params": { "filePath": "./src/calculator.test.ts" }
      },
      "correlationId": "abc-123"
    }
  },
  "id": 10
}
```

**Response (Denied):**
```json
{
  "jsonrpc": "2.0",
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"decision\":\"deny\",\"violations\":[{\"type\":\"out_of_order\",\"severity\":\"error\",\"message\":\"Cannot execute step 'implement' before completing step 'plan'. Current step: 'plan'\",\"ruleId\":\"strict_ordering\"}],\"metadata\":{\"evaluationDurationMs\":2}}"
      }
    ],
    "isError": false
  },
  "id": 10
}
```

The Claude plugin agent must check the `decision` field and only proceed if `decision === 'allow'`.

---

## Idempotency

All state-mutating operations (`workflow_init`, `workflow_record_step`, `workflow_complete`, `workflow_fail`, `workflow_cancel`) require an `idempotencyKey` parameter.

### Idempotency Behavior

- **First request with key K**: Execute operation, store result with key K
- **Subsequent requests with key K and same params**: Return cached result
- **Subsequent requests with key K and different params**: Return error `-32006` (Idempotency Violation)

### Idempotency Key Format

Recommended format: `{sessionId}:{operation}:{nonce}`

Example: `880e8400-e29b-41d4-a716-446655440000:workflow_init:1707825600000`

### Idempotency Storage

The `StateStore` implementation must track idempotency keys with:
- Key: `{workflowId}:{operation}:{idempotencyKey}`
- Value: Serialized response
- TTL: 24 hours

---

## Performance Requirements

- **Tool list**: < 10ms
- **Ability detection**: < 10ms for 1000 abilities
- **Context resolution**: < 500ms (including file reads)
- **Workflow init**: < 100ms
- **Authorization check**: < 5ms
- **State updates**: < 50ms

---

## Testing Requirements

### Unit Tests
- Schema validation for all tool inputs and outputs
- Error code coverage for all error scenarios
- Idempotency key collision handling

### Integration Tests
- Full handshake sequence
- Tool call round-trips with real StateStore
- Strict mode blocking verification
- Concurrent workflow handling

### Conformance Tests
- MCP protocol compliance
- JSON-RPC 2.0 compliance
- Version negotiation scenarios

---

## Implementation Notes

1. **Transport**: The MCP server should support stdio transport for local Claude Code plugin integration.

2. **State Isolation**: Each tool call must acquire a workflow lock before mutating state.

3. **Error Handling**: All errors must include structured `data` field with `type`, `details`, and `retryable` flags.

4. **Logging**: All tool calls must emit structured logs with `correlationId` for distributed tracing.

5. **Graceful Shutdown**: On shutdown, the server must flush pending state writes and release all locks.

6. **Recovery**: On startup, the server must scan for workflows in `running` state and transition them to `blocked` with recovery reason.
