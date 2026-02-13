# Execution Flow Sequences

## Purpose

This document provides detailed sequence diagrams and data flow descriptions for the three execution modes (strict, flexible, suggestive), along with concrete walkthroughs and error flow scenarios.

## Related documents

- [01-purpose-and-goals.md](./01-purpose-and-goals.md) - Execution modes
- [11-interface-specifications.md](./11-interface-specifications.md) - Core interfaces
- [12-mcp-protocol-specification.md](./12-mcp-protocol-specification.md) - MCP tool flows
- [14-state-machine-specification.md](./14-state-machine-specification.md) - State transitions

---

## Strict Mode End-to-End Flow

In **strict mode**, step ordering is strictly enforced. Out-of-order actions are blocked by the policy engine.

### Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant Plugin as Claude Plugin
    participant MCP as MCP Server
    participant Core as Ability Core
    participant Policy as Policy Engine
    participant State as State Store
    participant Gateway as Action Gateway
    
    User->>Plugin: "Write tests for calculator"
    
    Note over Plugin: Generate correlation ID
    
    Plugin->>MCP: ability_detect(message)
    MCP->>Core: detectAbilities(message)
    Core-->>MCP: candidates=[testing-assistant: 0.92]
    MCP-->>Plugin: candidates
    
    Note over Plugin: User confirms ability
    
    Plugin->>MCP: ability_get_context(abilityId)
    MCP->>Core: resolveContext(abilityId)
    Core-->>MCP: contextEnvelope
    MCP-->>Plugin: contextEnvelope
    
    Plugin->>MCP: workflow_init(abilityId, sessionId)
    MCP->>State: initWorkflow()
    State-->>MCP: workflowMetadata (state=pending)
    MCP->>Core: createWorkflowPlan()
    Core-->>MCP: workflowPlan
    MCP->>State: updateWorkflowState(state=running)
    State-->>MCP: workflowMetadata (state=running)
    MCP-->>Plugin: {workflowId, plan}
    
    Note over Plugin: Execute Step 1: "analyze"
    
    Plugin->>MCP: workflow_authorize_action(stepId="analyze")
    MCP->>State: getWorkflow()
    State-->>MCP: metadata (currentStep="analyze")
    MCP->>Policy: evaluatePolicy(step, action)
    Policy-->>MCP: decision=allow (step matches)
    MCP-->>Plugin: {decision: "allow"}
    
    Plugin->>Gateway: executeAction(read file)
    Gateway-->>Plugin: result={success: true, data: {...}}
    
    Plugin->>MCP: workflow_record_step(stepId="analyze", status="completed")
    MCP->>State: recordStepResult()
    State->>State: update currentStep to "plan"
    State-->>MCP: updated metadata
    MCP-->>Plugin: {success: true}
    
    Note over Plugin: Attempt Step 3 (out of order): "implement"
    
    Plugin->>MCP: workflow_authorize_action(stepId="implement")
    MCP->>State: getWorkflow()
    State-->>MCP: metadata (currentStep="plan")
    MCP->>Policy: evaluatePolicy(step, action)
    Policy-->>MCP: decision=deny (out_of_order violation)
    MCP-->>Plugin: {decision: "deny", violations: [...]}
    
    Note over Plugin: BLOCKED - surface error to user
    
    Plugin->>User: "Error: Cannot execute step 'implement' before 'plan'"
    
    Note over Plugin: Execute Step 2 (correct order): "plan"
    
    Plugin->>MCP: workflow_authorize_action(stepId="plan")
    MCP->>Policy: evaluatePolicy(step, action)
    Policy-->>MCP: decision=allow
    MCP-->>Plugin: {decision: "allow"}
    
    Plugin->>Gateway: executeAction(analyze)
    Gateway-->>Plugin: result={success: true}
    
    Plugin->>MCP: workflow_record_step(stepId="plan", status="completed")
    MCP->>State: recordStepResult()
    State-->>MCP: updated metadata
    MCP-->>Plugin: {success: true}
    
    Note over Plugin: Now "implement" is allowed
    
    Plugin->>MCP: workflow_authorize_action(stepId="implement")
    MCP->>Policy: evaluatePolicy(step, action)
    Policy-->>MCP: decision=allow
    MCP-->>Plugin: {decision: "allow"}
    
    Plugin->>Gateway: executeAction(write)
    Gateway-->>Plugin: result={success: true}
    
    Plugin->>MCP: workflow_record_step(stepId="implement", status="completed")
    MCP->>State: recordStepResult()
    State-->>MCP: updated metadata
    MCP-->>Plugin: {success: true}
    
    Plugin->>MCP: workflow_complete(workflowId)
    MCP->>State: updateWorkflowState(state=completed)
    State-->>MCP: final metadata
    MCP-->>Plugin: {success: true}
    
    Plugin->>User: "Tests written successfully!"
```

---

## Flexible Mode with Deviation Handling

In **flexible mode**, deviations from the preferred order are logged but may be allowed based on policy evaluation.

### Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant Plugin as OpenCode Plugin
    participant Core as Ability Core
    participant Policy as Policy Engine
    participant State as State Store
    participant Gateway as Action Gateway
    
    User->>Plugin: "Write tests for calculator"
    
    Plugin->>Core: detectAbilities(message)
    Core-->>Plugin: candidates=[testing-assistant: 0.92]
    
    Plugin->>Core: resolveContext(abilityId)
    Core-->>Plugin: contextEnvelope
    
    Plugin->>State: initWorkflow()
    State-->>Plugin: workflowMetadata
    Plugin->>Core: createWorkflowPlan()
    Core-->>Plugin: workflowPlan
    Plugin->>State: updateWorkflowState(state=running)
    
    Note over Plugin: Execute Step 1: "analyze"
    
    Plugin->>Policy: evaluatePolicy(step="analyze", action)
    Policy-->>Plugin: decision=allow
    
    Plugin->>Gateway: executeAction(read)
    Gateway-->>Plugin: result={success: true}
    
    Plugin->>State: recordStepResult(stepId="analyze")
    State-->>Plugin: updated metadata
    
    Note over Plugin: User skips to Step 3: "implement"
    
    Plugin->>Policy: evaluatePolicy(step="implement", action)
    Note over Policy: Step 2 "plan" was skipped<br/>Evaluate deviation policy
    Policy->>Policy: checkDeviationPolicy()
    Note over Policy: Flexible mode allows<br/>with warning
    Policy-->>Plugin: decision=warn (deviation logged)
    
    Note over Plugin: Log warning, proceed
    
    Plugin->>Gateway: executeAction(write)
    Gateway-->>Plugin: result={success: true}
    
    Plugin->>State: recordStepResult(stepId="implement")
    State->>State: mark "plan" as skipped
    State-->>Plugin: updated metadata
    
    Note over Plugin: Continue with remaining steps
    
    Plugin->>State: updateWorkflowState(state=completed)
    State-->>Plugin: final metadata
    
    Plugin->>User: "Tests written (with deviations logged)"
```

---

## Suggestive Mode Flow

In **suggestive mode**, the workflow provides advisory guidance without blocking any actions.

### Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant Plugin as OpenCode Plugin
    participant Core as Ability Core
    participant State as State Store
    participant Gateway as Action Gateway
    
    User->>Plugin: "Write tests for calculator"
    
    Plugin->>Core: detectAbilities(message)
    Core-->>Plugin: candidates=[testing-assistant: 0.85]
    
    Plugin->>Core: resolveContext(abilityId)
    Core-->>Plugin: contextEnvelope (hints, constraints)
    
    Plugin->>State: initWorkflow()
    State-->>Plugin: workflowMetadata
    Plugin->>Core: createWorkflowPlan()
    Core-->>Plugin: workflowPlan (advisory)
    
    Note over Plugin: Inject context hints to LLM
    
    Plugin->>User: Context: "Use AAA pattern, write descriptive test names"
    
    Note over Plugin: LLM decides to skip directly to writing
    
    Plugin->>Gateway: executeAction(write test file)
    Gateway-->>Plugin: result={success: true}
    
    Note over Plugin: Track action but no blocking
    
    Plugin->>State: recordStepResult(stepId="implement", note="skipped analysis")
    State-->>Plugin: updated metadata
    
    Plugin->>Gateway: executeAction(run tests)
    Gateway-->>Plugin: result={success: true}
    
    Plugin->>State: recordStepResult(stepId="verify")
    State-->>Plugin: updated metadata
    
    Plugin->>State: updateWorkflowState(state=completed)
    State-->>Plugin: final metadata
    
    Plugin->>User: "Tests written and verified!"
    
    Note over State: Workflow completed<br/>with deviations tracked<br/>for analytics
```

---

## Data Flow Through Components

### User Message → Detection → Execution → Completion

#### 1. User Message Entry

**Input:**
- User message: `"Write tests for calculator"`
- Session context: `{ cwd: "/project", recentFiles: ["calculator.ts"] }`

**Processing:**
- Plugin receives message
- Generates correlation ID: `cor_1707825600000_a1b2c3d4`

---

#### 2. Ability Detection

**Input:**
- Message
- Session context
- Correlation ID

**Processing:**
```typescript
// Plugin → Core
const candidates = await abilityCore.detectAbilities(message, {
  sessionContext,
  correlationId,
});
```

**Output:**
```typescript
{
  candidates: [
    {
      abilityId: 'testing-assistant',
      abilityVersion: '1.0.0',
      name: 'Testing Assistant',
      confidenceScore: 0.92,
      matchedTriggers: [
        { type: 'keyword', pattern: 'write tests', weight: 0.9 }
      ],
      mode: 'flexible'
    }
  ],
  metadata: {
    totalAbilities: 50,
    evaluationDurationMs: 8
  }
}
```

---

#### 3. Context Resolution

**Input:**
- Ability ID: `testing-assistant`
- Ability version: `1.0.0`
- Session ID
- Environment: `{ cwd, isGitRepo, platform }`

**Processing:**
```typescript
const context = await abilityCore.resolveContext(
  abilityId,
  abilityVersion,
  sessionId,
  environment
);
```

**Output:**
- `ContextEnvelope` with resolved files, hints, constraints, capabilities

---

#### 4. Workflow Initialization

**Input:**
- Ability ID
- Session ID
- Trigger message
- Confidence score
- Idempotency key

**Processing:**
```typescript
// MCP → State Store
const workflowMetadata = await stateStore.initWorkflow(
  workflowId,
  abilityId,
  abilityVersion,
  mode,
  idempotencyKey
);

// MCP → Core
const workflowPlan = await abilityCore.createWorkflowPlan(
  abilityDefinition,
  context
);
```

**Output:**
- Workflow ID: `550e8400-e29b-41d4-a716-446655440000`
- Workflow plan with ordered steps
- Workflow metadata (state=`pending`)

---

#### 5. Step Execution Loop

**For each step:**

**5a. Authorization Check**

**Input:**
- Workflow ID
- Step ID
- Action to execute

**Processing:**
```typescript
const authorization = await mcpServer.authorizeAction({
  workflowId,
  stepId,
  action,
  correlationId,
});
```

**Output:**
```typescript
{
  decision: 'allow' | 'deny' | 'warn',
  violations: [...],
  metadata: { evaluationDurationMs: 3 }
}
```

---

**5b. Action Execution**

**Input:**
- Action context (workflow, step, action, context envelope)
- Timeout

**Processing:**
```typescript
const result = await actionGateway.executeAction({
  sessionId,
  workflowId,
  stepId,
  action,
  context,
  timeoutMs,
  correlationId,
});
```

**Output:**
```typescript
{
  executionId: '990e8400-...',
  success: true,
  data: { filePath: './calculator.ts', content: '...' },
  durationMs: 120,
  validationResults: { passed: true, failures: [] },
  metadata: { tokenCount: 500, tool: 'mcp_read' }
}
```

---

**5c. Result Recording**

**Input:**
- Workflow ID
- Step result
- Idempotency key

**Processing:**
```typescript
await stateStore.recordStepResult(workflowId, {
  stepId,
  status: 'completed',
  startedAt,
  completedAt,
  durationMs,
  retryAttempts: 0,
  outputSummary: 'Successfully read calculator.ts',
}, idempotencyKey);
```

**Output:**
- Updated workflow metadata
- State advanced to next step

---

#### 6. Workflow Completion

**Input:**
- Workflow ID
- Completion summary
- Idempotency key

**Processing:**
```typescript
await stateStore.updateWorkflowState(workflowId, {
  state: 'completed',
  completedAt: new Date(),
}, expectedVersion);
```

**Output:**
- Final workflow metadata (state=`completed`)
- Event logged: `workflow_completed`

---

## Concrete Walkthrough: Testing Assistant (Strict Mode)

### Setup

**Ability:** `testing-assistant` (v1.0.0)
**Mode:** `strict`
**Steps:** `analyze` → `plan` → `implement` → `verify`

### Walkthrough

#### T=0s: User Message

User: `"Write tests for the calculator module"`

Plugin generates correlation ID: `cor_1707825600000_a1b2c3d4`

---

#### T=0.01s: Ability Detection

Plugin calls `ability_detect`:

```typescript
{
  message: "Write tests for the calculator module",
  sessionContext: { cwd: "/project" },
  maxCandidates: 3,
  minConfidence: 0.5
}
```

**Result:**
- Matched: `testing-assistant` (confidence: 0.92)
- Duration: 8ms

---

#### T=0.02s: Context Resolution

Plugin calls `ability_get_context`:

```typescript
{
  abilityId: "testing-assistant",
  abilityVersion: "1.0.0",
  sessionId: "session-456",
  environment: {
    cwd: "/project",
    isGitRepo: true,
    platform: "darwin"
  }
}
```

**Result:**
- Loaded: `testing-guide.md` (1500 tokens)
- Hints: 2
- Constraints: 2
- Total tokens: 2000
- Duration: 450ms

---

#### T=0.5s: Workflow Initialization

Plugin calls `workflow_init`:

```typescript
{
  abilityId: "testing-assistant",
  abilityVersion: "1.0.0",
  sessionId: "session-456",
  triggerMessage: "Write tests for the calculator module",
  confidenceScore: 0.92,
  idempotencyKey: "session-456:workflow_init:1707825600000"
}
```

**Result:**
- Workflow ID: `workflow-789`
- Plan with 4 steps
- State: `running`
- Current step: `analyze`

---

#### T=1s: Execute Step 1 (analyze)

**Authorization:**
```typescript
workflow_authorize_action({
  workflowId: "workflow-789",
  stepId: "analyze",
  action: { type: "read", params: { filePath: "./src/calculator.ts" } }
})
```

**Result:** `decision: "allow"` (first step, valid)

**Execution:**
- Read file `./src/calculator.ts`
- Duration: 120ms
- Success: true

**Recording:**
```typescript
workflow_record_step({
  workflowId: "workflow-789",
  stepResult: {
    stepId: "analyze",
    status: "completed",
    durationMs: 120,
    retryAttempts: 0
  }
})
```

**State Update:**
- Current step: `plan` (advanced)
- Completed steps: `[analyze]`

---

#### T=2s: Attempt Step 3 (OUT OF ORDER)

**Authorization:**
```typescript
workflow_authorize_action({
  workflowId: "workflow-789",
  stepId: "implement",
  action: { type: "write", params: { filePath: "./src/calculator.test.ts" } }
})
```

**Result:**
```typescript
{
  decision: "deny",
  violations: [{
    type: "out_of_order",
    severity: "error",
    message: "Cannot execute step 'implement' before completing step 'plan'",
    ruleId: "strict_ordering"
  }]
}
```

**Plugin Action:**
- Surface error to user
- Do NOT execute action
- Wait for correct step

---

#### T=3s: Execute Step 2 (plan)

**Authorization:** `decision: "allow"`

**Execution:**
- Analyze test scenarios
- Duration: 500ms
- Success: true

**Recording:**
- Step `plan` completed
- Current step: `implement`

---

#### T=4s: Execute Step 3 (implement)

**Authorization:** `decision: "allow"` (now valid)

**Execution:**
- Write test file
- Duration: 2000ms
- Success: true

**Recording:**
- Step `implement` completed
- Current step: `verify`

---

#### T=6s: Execute Step 4 (verify)

**Authorization:** `decision: "allow"`

**Execution:**
- Run `npm test`
- Duration: 5000ms
- Success: true

**Recording:**
- Step `verify` completed
- All steps complete

---

#### T=11s: Workflow Completion

Plugin calls `workflow_complete`:

```typescript
{
  workflowId: "workflow-789",
  summary: "Tests written and verified successfully",
  idempotencyKey: "session-456:workflow_complete:1707825611000"
}
```

**Result:**
- State: `completed`
- Total duration: 11000ms
- Total steps: 4
- Failed steps: 0
- Retry count: 0

---

## Error Flow Diagrams

### 1. Step Timeout

```mermaid
sequenceDiagram
    participant Plugin
    participant Gateway as Action Gateway
    participant State as State Store
    
    Plugin->>Gateway: executeAction(step, timeout=30s)
    
    Note over Gateway: Action takes 35s
    
    Gateway-->>Plugin: error={type: "TIMEOUT"}
    
    Plugin->>State: recordStepResult(status="failed", error)
    State->>State: update state to "blocked"
    State-->>Plugin: metadata (state=blocked, reason=timeout)
    
    Plugin->>Plugin: Present recovery options to user
    
    alt User chooses "Retry"
        Plugin->>State: resumeWorkflow(decision="resume")
        State->>State: state=running
        Plugin->>Gateway: executeAction(retry)
    else User chooses "Fail"
        Plugin->>State: failWorkflow()
        State->>State: state=failed
    end
```

---

### 2. Policy Violation (Strict Mode)

```mermaid
sequenceDiagram
    participant Plugin
    participant MCP
    participant Policy as Policy Engine
    
    Plugin->>MCP: workflow_authorize_action(stepId="implement")
    MCP->>Policy: evaluatePolicy(step, action)
    
    Note over Policy: Current step is "plan"<br/>Requested step is "implement"<br/>Mode is "strict"
    
    Policy-->>MCP: decision=deny (out_of_order)
    MCP-->>Plugin: {decision: "deny", violations: [...]}
    
    Note over Plugin: Do NOT execute action
    
    Plugin->>Plugin: Surface error to user
    Plugin->>Plugin: Show expected step: "plan"
```

---

### 3. Execution Failure with Retry

```mermaid
sequenceDiagram
    participant Plugin
    participant Gateway
    participant State
    
    Plugin->>Gateway: executeAction(step)
    Gateway-->>Plugin: error={type: "NETWORK_ERROR", retryable: true}
    
    Note over Plugin: Check retry policy<br/>Attempt 1 of 2
    
    Plugin->>Plugin: Wait 1000ms (exponential backoff)
    
    Plugin->>Gateway: executeAction(step) [retry 1]
    Gateway-->>Plugin: error={type: "NETWORK_ERROR", retryable: true}
    
    Note over Plugin: Attempt 2 of 2
    
    Plugin->>Plugin: Wait 2000ms (exponential backoff)
    
    Plugin->>Gateway: executeAction(step) [retry 2]
    Gateway-->>Plugin: error={type: "NETWORK_ERROR", retryable: true}
    
    Note over Plugin: Max retries exhausted
    
    Plugin->>State: recordStepResult(status="failed", retryAttempts=2)
    State->>State: state=blocked
    State-->>Plugin: metadata (state=blocked, reason=execution_error)
```

---

## Validation Criteria

### Sequence Diagram Accuracy
- [ ] All three execution modes have complete sequence diagrams
- [ ] Diagrams show correct component interactions
- [ ] Error flows are documented

### Data Flow Completeness
- [ ] Input/output for each component is specified
- [ ] Data transformations are clear
- [ ] Concrete examples are provided

### Walkthrough Realism
- [ ] Walkthrough uses realistic timing
- [ ] All steps are accounted for
- [ ] Error scenarios are included

### Error Flow Coverage
- [ ] Timeout handling
- [ ] Policy violation
- [ ] Execution failure with retry
- [ ] Recovery options
