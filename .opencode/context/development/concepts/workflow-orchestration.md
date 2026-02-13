# Workflow Orchestration

**Core Idea**: Executes multi-step workflows with state persistence, drift prevention, and rollback support. Tracks progress, handles failures, and prevents agent from getting distracted during execution.

**Last Updated**: 2026-01-27

---

## Key Points

- **State management**: Persists workflow state to disk (`.tmp/ability-control/workflows/`)
- **Drift prevention**: Locks session during workflow, blocks unrelated actions
- **Rollback support**: Executes rollback handlers in reverse order on failure
- **Progress tracking**: Shows toast notifications with step progress
- **Handler execution**: Runs TypeScript functions with timeout enforcement
- **User confirmation**: Prompts user at specific steps before proceeding

---

## Workflow Execution Flow

```
User triggers workflow ability
  ↓
Initialize workflow state
  ↓
Register with drift prevention (lock session)
  ↓
Execute steps in order:
  - Handler steps → Load and execute TypeScript
  - User confirmation → Show TUI prompt
  - Subagent steps → Execute via client.task
  ↓
Handle failures:
  - stop → Halt immediately
  - rollback → Execute rollback handlers
  - continue → Log error, proceed
  ↓
Persist state to disk
  ↓
Unregister from drift prevention (unlock)
  ↓
Show completion toast
```

---

## Workflow YAML Example

```yaml
name: deploy-production
workflow:
  enforceOrder: true
  allowInterruption: false
  timeout: 300000  # 5 minutes
  
  steps:
    - name: run-tests
      type: handler
      handler: "handlers/run-tests.ts"
      timeout: 60000
      on_failure:
        action: "stop"
    
    - name: confirm-deployment
      type: user-confirmation
      prompt: "Deploy to production?"
      options:
        - label: "Deploy"
          value: "deploy"
          action: "continue"
        - label: "Cancel"
          value: "cancel"
          action: "stop"
    
    - name: deploy
      type: handler
      handler: "handlers/deploy.ts"
      timeout: 120000
      on_failure:
        action: "rollback"
        rollbackHandler: "handlers/rollback-deploy.ts"
```

---

## Drift Prevention

**Problem**: Agent gets distracted during workflow execution
```
Workflow running: deploy-production
  ↓
Agent asks itself: "Should we run tests first?"
  ↓
Triggers test-runner ability
  ↓
INFINITE LOOP ❌
```

**Solution**: Block unrelated actions during workflow
```typescript
// drift-prevention.ts
shouldBlockAction(sessionId: string, userText: string): DriftCheck {
  const workflow = this.activeWorkflows.get(sessionId)
  if (!workflow) return { blocked: false }
  
  // Check if message is workflow-related
  const isRelated = this.isWorkflowRelated(userText, workflow)
  
  if (!isRelated) {
    return {
      blocked: true,
      reason: "Workflow in progress",
      suggestion: "Complete current workflow or cancel it first"
    }
  }
  
  return { blocked: false }
}
```

---

## State Persistence

**Workflow State**:
```json
{
  "workflowId": "deploy-production-2026-01-27T10-30-15",
  "abilityName": "deploy-production",
  "sessionId": "session-123",
  "status": "in_progress",
  "currentStepIndex": 1,
  "currentStepName": "confirm-deployment",
  "completedSteps": ["run-tests"],
  "failedSteps": [],
  "progress": 33,
  "startTime": 1706356215000,
  "locked": true
}
```

**Location**: `.tmp/ability-control/workflows/{workflowId}.json`

---

## Reference

- **Implementation**: `packages/plugin/src/workflow/orchestrator.ts`
- **State machine**: `packages/plugin/src/workflow/state-machine.ts`
- **Drift prevention**: `packages/plugin/src/workflow/drift-prevention.ts`
- **Handler execution**: `packages/plugin/src/workflow/handler-executor.ts`

**Related**:
- [ability-control.md](ability-control.md) - Overall architecture
- [safety-mechanisms.md](safety-mechanisms.md) - Security features
