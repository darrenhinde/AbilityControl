# State Machine Specification

## Purpose

This document defines the workflow execution state machine, including all states, transitions, guards, terminal conditions, and recovery procedures.

## Related documents

- [11-interface-specifications.md](./11-interface-specifications.md) - WorkflowState enum and interfaces
- [03-context-actions-and-state.md](./03-context-actions-and-state.md) - State flow requirements
- [04-reliability-and-safety.md](./04-reliability-and-safety.md) - Recovery and safety requirements

---

## State Machine Overview

The workflow execution state machine tracks the lifecycle of a workflow from initialization through completion or failure.

**Design principles:**
- Deterministic transitions
- No silent state changes
- All transitions logged as events
- Recovery-safe (restart from any state)

---

## State Diagram

```mermaid
stateDiagram-v2
    [*] --> pending: workflow_init
    
    pending --> running: start_workflow
    pending --> cancelled: cancel_workflow
    
    running --> running: step_completed
    running --> blocked: step_timeout
    running --> blocked: policy_violation
    running --> blocked: execution_error
    running --> failed: unrecoverable_error
    running --> completed: final_step_completed
    running --> cancelled: cancel_workflow
    
    blocked --> running: resume_workflow
    blocked --> failed: fail_workflow
    blocked --> cancelled: cancel_workflow
    
    completed --> [*]
    failed --> [*]
    cancelled --> [*]
    
    note right of running
        Non-terminal state
        May loop on step completion
    end note
    
    note right of blocked
        Non-terminal state
        Requires manual intervention
    end note
    
    note right of completed
        Terminal state
        Successful completion
    end note
    
    note right of failed
        Terminal state
        Unrecoverable failure
    end note
    
    note right of cancelled
        Terminal state
        User/system cancellation
    end note
```

---

## State Definitions

### pending

**Description:** Workflow initialized but not yet started.

**Characteristics:**
- `currentStepId`: `null`
- `completedSteps`: empty
- `failedSteps`: empty
- `startedAt`: not set

**Valid Transitions:**
- → `running` (start_workflow)
- → `cancelled` (cancel_workflow)

**Terminal:** No

---

### running

**Description:** Workflow is actively executing steps.

**Characteristics:**
- `currentStepId`: ID of current step
- `completedSteps`: set of completed step IDs
- `startedAt`: timestamp of workflow start

**Valid Transitions:**
- → `running` (step_completed, continue to next step)
- → `blocked` (step_timeout, policy_violation, execution_error)
- → `completed` (final_step_completed)
- → `failed` (unrecoverable_error)
- → `cancelled` (cancel_workflow)

**Terminal:** No

---

### blocked

**Description:** Workflow execution is paused due to an error, timeout, or policy violation. Requires manual intervention to resume or fail.

**Characteristics:**
- `currentStepId`: ID of step where blocking occurred
- `blockReason`: Reason for blocking (timeout, policy, error)
- `blockDetails`: Error details or violation info

**Valid Transitions:**
- → `running` (resume_workflow)
- → `failed` (fail_workflow)
- → `cancelled` (cancel_workflow)

**Terminal:** No

**Recovery Options:**
1. **Resume:** Retry the blocked step
2. **Fail:** Mark workflow as failed
3. **Cancel:** Cancel the workflow

---

### completed

**Description:** Workflow finished successfully.

**Characteristics:**
- `currentStepId`: ID of final step
- `completedSteps`: all workflow steps
- `completedAt`: timestamp of completion

**Valid Transitions:** None

**Terminal:** Yes

---

### failed

**Description:** Workflow failed with an unrecoverable error.

**Characteristics:**
- `currentStepId`: ID of step where failure occurred
- `failedSteps`: set including failed step
- `completedAt`: timestamp of failure
- `error`: Error details (type, message, stack)

**Valid Transitions:** None

**Terminal:** Yes

---

### cancelled

**Description:** Workflow was cancelled by user or system.

**Characteristics:**
- `currentStepId`: ID of step where cancellation occurred
- `completedAt`: timestamp of cancellation
- `cancellationReason`: Reason for cancellation

**Valid Transitions:** None

**Terminal:** Yes

---

## Complete Transition Table

| From State | Event | Guard Conditions | To State | Side Effects |
|------------|-------|------------------|----------|--------------|
| `pending` | `start_workflow` | - Workflow plan exists<br>- No concurrent execution | `running` | - Set `startedAt`<br>- Set `currentStepId` to first step<br>- Emit `workflow_started` event |
| `pending` | `cancel_workflow` | - Workflow not started | `cancelled` | - Set `completedAt`<br>- Set `cancellationReason`<br>- Emit `workflow_cancelled` event |
| `running` | `step_completed` | - Step is current step<br>- Postconditions satisfied<br>- Not final step | `running` | - Add step to `completedSteps`<br>- Advance `currentStepId` to next step<br>- Emit `step_completed` event |
| `running` | `final_step_completed` | - Step is current step<br>- Step is final step<br>- Postconditions satisfied | `completed` | - Add step to `completedSteps`<br>- Set `completedAt`<br>- Emit `workflow_completed` event |
| `running` | `step_timeout` | - Step exceeded `timeoutMs` | `blocked` | - Set `blockReason` = 'timeout'<br>- Set `blockDetails`<br>- Emit `step_timeout` event |
| `running` | `policy_violation` | - Action blocked by policy | `blocked` | - Set `blockReason` = 'policy_violation'<br>- Set `blockDetails`<br>- Emit `policy_violation` event |
| `running` | `execution_error` | - Step execution failed<br>- Error is retryable<br>- Retry attempts remaining | `running` | - Increment retry count<br>- Apply retry delay<br>- Emit `step_retry` event |
| `running` | `execution_error` | - Step execution failed<br>- Error is retryable<br>- No retry attempts remaining | `blocked` | - Set `blockReason` = 'execution_error'<br>- Set `blockDetails`<br>- Emit `step_failed` event |
| `running` | `unrecoverable_error` | - Error is non-retryable | `failed` | - Add step to `failedSteps`<br>- Set `completedAt`<br>- Set `error`<br>- Emit `workflow_failed` event |
| `running` | `cancel_workflow` | - User requests cancellation | `cancelled` | - Set `completedAt`<br>- Set `cancellationReason`<br>- Emit `workflow_cancelled` event |
| `blocked` | `resume_workflow` | - Block reason is recoverable<br>- User approves resume | `running` | - Clear `blockReason` and `blockDetails`<br>- Emit `workflow_resumed` event |
| `blocked` | `fail_workflow` | - User decides to fail | `failed` | - Add current step to `failedSteps`<br>- Set `completedAt`<br>- Set `error`<br>- Emit `workflow_failed` event |
| `blocked` | `cancel_workflow` | - User requests cancellation | `cancelled` | - Set `completedAt`<br>- Set `cancellationReason`<br>- Emit `workflow_cancelled` event |

---

## Transition Guards

Guards are boolean conditions that must be satisfied for a transition to proceed.

### 1. Workflow Plan Exists

```typescript
function hasWorkflowPlan(workflowId: string): boolean {
  const workflow = stateStore.getWorkflow(workflowId);
  return workflow !== null && workflow.plan !== undefined;
}
```

### 2. No Concurrent Execution

```typescript
async function noConcurrentExecution(workflowId: string): Promise<boolean> {
  const lockAcquired = await stateStore.acquireLock(workflowId, 30000);
  return lockAcquired;
}
```

### 3. Step is Current Step

```typescript
function isCurrentStep(workflowId: string, stepId: string): boolean {
  const workflow = stateStore.getWorkflow(workflowId);
  return workflow?.currentStepId === stepId;
}
```

### 4. Postconditions Satisfied

```typescript
async function postconditionsSatisfied(
  workflowId: string,
  stepId: string,
  result: StepExecutionResult
): Promise<boolean> {
  const workflow = stateStore.getWorkflow(workflowId);
  const step = workflow?.plan.steps.find(s => s.stepId === stepId);
  
  if (!step) return false;
  
  for (const postcondition of step.postconditions) {
    const satisfied = await evaluateCondition(postcondition, result);
    if (!satisfied) return false;
  }
  
  return true;
}
```

### 5. Step is Final Step

```typescript
function isFinalStep(workflowId: string, stepId: string): boolean {
  const workflow = stateStore.getWorkflow(workflowId);
  const steps = workflow?.plan.steps || [];
  const lastStep = steps[steps.length - 1];
  return lastStep?.stepId === stepId;
}
```

### 6. Step Exceeded Timeout

```typescript
function stepExceededTimeout(
  step: WorkflowStep,
  startedAt: Date,
  completedAt: Date
): boolean {
  const durationMs = completedAt.getTime() - startedAt.getTime();
  return durationMs > step.timeoutMs;
}
```

### 7. Error is Retryable

```typescript
function isRetryableError(error: ExecutionError): boolean {
  const retryableTypes = [
    'TIMEOUT',
    'NETWORK_ERROR',
    'TEMPORARY_FAILURE',
    'RESOURCE_UNAVAILABLE',
  ];
  return retryableTypes.includes(error.type);
}
```

### 8. Retry Attempts Remaining

```typescript
function hasRetryAttemptsRemaining(
  currentAttempts: number,
  maxAttempts: number
): boolean {
  return currentAttempts < maxAttempts;
}
```

---

## Terminal vs Non-Terminal States

### Non-Terminal States

States from which the workflow can transition to other states.

- `pending`
- `running`
- `blocked`

**Characteristics:**
- Require monitoring
- May have pending actions
- Can transition to terminal states

---

### Terminal States

States that represent the end of a workflow lifecycle.

- `completed`
- `failed`
- `cancelled`

**Characteristics:**
- No further transitions
- Workflow is immutable
- Can be archived/cleaned up
- Must persist final state permanently (or until retention policy)

---

## Recovery Procedures

### Recovery on Process Restart

When the MCP server or plugin process restarts, workflows in non-terminal states must be recovered.

#### Recovery Algorithm

```typescript
async function recoverWorkflows(stateStore: StateStore): Promise<void> {
  const runningWorkflows = await stateStore.listWorkflowsByState('running');
  
  for (const workflow of runningWorkflows) {
    await stateStore.updateWorkflowState(
      workflow.workflowId,
      {
        state: 'blocked',
        blockReason: 'process_restart',
        blockDetails: {
          message: 'Workflow was interrupted by process restart',
          recoveryOptions: ['resume', 'fail', 'cancel'],
        },
      },
      workflow.version
    );
    
    await stateStore.appendEvent({
      eventId: generateUUID(),
      workflowId: workflow.workflowId,
      eventType: 'workflow_blocked',
      fromState: 'running',
      toState: 'blocked',
      data: {
        reason: 'process_restart',
        timestamp: new Date().toISOString(),
      },
      actor: 'system',
      timestamp: new Date(),
      idempotencyKey: `recovery:${workflow.workflowId}:${Date.now()}`,
    });
  }
}
```

#### Recovery Options for User

When a workflow is recovered as `blocked`, present the user with options:

1. **Resume:** Continue from the interrupted step
   - Re-execute the step that was interrupted
   - Continue with remaining steps

2. **Fail:** Mark workflow as failed
   - Move to `failed` state
   - Preserve error details

3. **Cancel:** Cancel the workflow
   - Move to `cancelled` state
   - Clean up resources

---

### Recovery from Blocked State

When a workflow is in `blocked` state, use the following procedure to resume:

```typescript
async function resumeWorkflow(
  workflowId: string,
  decision: 'resume' | 'fail' | 'cancel',
  actor: string
): Promise<void> {
  const workflow = await stateStore.getWorkflow(workflowId);
  
  if (workflow.state !== 'blocked') {
    throw new Error(`Cannot resume workflow in state: ${workflow.state}`);
  }
  
  switch (decision) {
    case 'resume':
      await stateStore.updateWorkflowState(
        workflowId,
        {
          state: 'running',
          blockReason: undefined,
          blockDetails: undefined,
        },
        workflow.version
      );
      
      await stateStore.appendEvent({
        eventId: generateUUID(),
        workflowId,
        eventType: 'workflow_resumed',
        fromState: 'blocked',
        toState: 'running',
        data: { decision, actor },
        actor,
        timestamp: new Date(),
        idempotencyKey: `resume:${workflowId}:${Date.now()}`,
      });
      break;
      
    case 'fail':
      await stateStore.updateWorkflowState(
        workflowId,
        {
          state: 'failed',
          completedAt: new Date(),
          error: {
            type: 'user_failed',
            message: 'User chose to fail blocked workflow',
          },
        },
        workflow.version
      );
      
      await stateStore.appendEvent({
        eventId: generateUUID(),
        workflowId,
        eventType: 'workflow_failed',
        fromState: 'blocked',
        toState: 'failed',
        data: { decision, actor },
        actor,
        timestamp: new Date(),
        idempotencyKey: `fail:${workflowId}:${Date.now()}`,
      });
      break;
      
    case 'cancel':
      await stateStore.updateWorkflowState(
        workflowId,
        {
          state: 'cancelled',
          completedAt: new Date(),
          cancellationReason: 'User cancelled blocked workflow',
        },
        workflow.version
      );
      
      await stateStore.appendEvent({
        eventId: generateUUID(),
        workflowId,
        eventType: 'workflow_cancelled',
        fromState: 'blocked',
        toState: 'cancelled',
        data: { decision, actor },
        actor,
        timestamp: new Date(),
        idempotencyKey: `cancel:${workflowId}:${Date.now()}`,
      });
      break;
  }
}
```

---

## Long-Running Workflow Handling

For workflows that exceed a reasonable execution time (e.g., > 1 hour), the system should support suspend/resume semantics.

### Suspend/Resume (Future Enhancement)

**Not implemented in v1**, but the state machine design supports it.

**Proposed approach:**
1. Add `suspended` state (non-terminal)
2. Transition `running` → `suspended` on explicit suspend request
3. Transition `suspended` → `running` on resume request
4. Persist partial results in state store
5. Reload partial results on resume

**Mermaid diagram with suspend:**
```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> running
    running --> suspended: suspend_workflow
    suspended --> running: resume_workflow
    running --> completed
    running --> failed
```

---

## Event Sourcing and Audit Trail

All state transitions must emit immutable events to the event log.

### Event Structure

See `StateTransitionEvent` in [11-interface-specifications.md](./11-interface-specifications.md).

### Event Types

| Event Type | Description |
|------------|-------------|
| `workflow_started` | Workflow transitioned from `pending` to `running` |
| `step_started` | Step execution began |
| `step_completed` | Step execution completed successfully |
| `step_failed` | Step execution failed |
| `step_timeout` | Step exceeded timeout |
| `policy_violation` | Action blocked by policy |
| `workflow_completed` | Workflow finished successfully |
| `workflow_failed` | Workflow failed with unrecoverable error |
| `workflow_cancelled` | Workflow was cancelled |
| `workflow_blocked` | Workflow moved to blocked state |
| `workflow_resumed` | Workflow resumed from blocked state |

### Event Log Guarantees

1. **Append-only:** Events are never modified or deleted
2. **Ordered:** Events have timestamps and can be replayed in order
3. **Durable:** Events are persisted before state updates
4. **Auditable:** Events include actor and idempotency key

---

## State Transition Validation

Before performing any state transition, validate:

### 1. Current State Check

```typescript
function validateTransition(
  fromState: WorkflowState,
  toState: WorkflowState,
  event: string
): void {
  const validTransitions = getValidTransitions(fromState);
  
  if (!validTransitions.includes(toState)) {
    throw new Error(
      `Invalid transition from ${fromState} to ${toState} on event ${event}`
    );
  }
}
```

### 2. Optimistic Lock Check

```typescript
async function updateWithVersionCheck(
  workflowId: string,
  updates: Partial<WorkflowExecutionMetadata>,
  expectedVersion: number
): Promise<WorkflowExecutionMetadata> {
  const result = await stateStore.updateWorkflowState(
    workflowId,
    updates,
    expectedVersion
  );
  
  if (result.version !== expectedVersion + 1) {
    throw new Error('Version conflict: workflow was updated concurrently');
  }
  
  return result;
}
```

### 3. Guard Condition Check

```typescript
async function checkGuards(
  transition: Transition,
  context: TransitionContext
): Promise<boolean> {
  for (const guard of transition.guards) {
    const satisfied = await guard.evaluate(context);
    if (!satisfied) {
      throw new Error(`Guard failed: ${guard.name}`);
    }
  }
  return true;
}
```

---

## Testing Requirements

### Unit Tests

1. **State Transitions:**
   - All valid transitions succeed
   - Invalid transitions throw errors
   - Guard conditions are checked

2. **Terminal State Detection:**
   - Terminal states reject all transitions
   - Non-terminal states allow valid transitions

3. **Recovery Logic:**
   - `running` workflows become `blocked` on restart
   - Resume/fail/cancel options work correctly

### Integration Tests

1. **Full Workflow Lifecycle:**
   - `pending` → `running` → `completed`
   - `pending` → `running` → `failed`
   - `pending` → `running` → `blocked` → `running` → `completed`

2. **Concurrency:**
   - Concurrent step updates use optimistic locking
   - Version conflicts are detected

3. **Event Sourcing:**
   - All transitions emit events
   - Event replay reconstructs state

### Example Test

```typescript
describe('State Machine', () => {
  it('should transition pending → running → completed', async () => {
    const workflowId = await stateStore.initWorkflow(
      'test-workflow',
      'testing-assistant',
      '1.0.0',
      'flexible',
      'idempotency-key-1'
    );
    
    let workflow = await stateStore.getWorkflow(workflowId);
    expect(workflow.state).toBe('pending');
    
    // Start workflow
    workflow = await stateStore.updateWorkflowState(
      workflowId,
      { state: 'running', currentStepId: 'step-1' },
      workflow.version
    );
    expect(workflow.state).toBe('running');
    
    // Complete all steps
    await stateStore.recordStepResult(
      workflowId,
      {
        stepId: 'step-1',
        status: 'completed',
        startedAt: new Date(),
        completedAt: new Date(),
        durationMs: 1000,
        retryAttempts: 0,
      },
      'idempotency-key-2'
    );
    
    // Mark completed
    workflow = await stateStore.updateWorkflowState(
      workflowId,
      { state: 'completed', completedAt: new Date() },
      workflow.version
    );
    expect(workflow.state).toBe('completed');
    
    // Verify terminal state
    await expect(
      stateStore.updateWorkflowState(
        workflowId,
        { state: 'running' },
        workflow.version
      )
    ).rejects.toThrow('Invalid transition from completed');
  });
});
```

---

## Validation Criteria

### Implementation Checklist

- [ ] All 6 states implemented
- [ ] All transitions in transition table implemented
- [ ] All guard conditions implemented
- [ ] Terminal state enforcement
- [ ] Recovery on restart
- [ ] Event sourcing for all transitions
- [ ] Optimistic locking with version checks

### Correctness Verification

- All valid transitions succeed
- All invalid transitions are rejected
- Terminal states cannot transition
- Recovery produces correct `blocked` state

### Event Audit Verification

- All transitions emit events
- Event log is append-only
- Events can be replayed to reconstruct state
