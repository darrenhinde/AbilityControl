# Adapter Translation Guide

## Purpose

This document specifies how platform-specific events and tools are translated to/from the core ability-control interfaces. It provides complete mapping tables and examples for both OpenCode and Claude Code adapters.

## Related documents

- [02-architecture-and-packages.md](./02-architecture-and-packages.md) - Adapter architecture
- [11-interface-specifications.md](./11-interface-specifications.md) - Core interfaces
- [12-mcp-protocol-specification.md](./12-mcp-protocol-specification.md) - MCP tool catalog

## External references

- OpenCode Plugin API: https://opencode.ai/docs/plugins/
- Claude Code Plugin API: https://code.claude.com/docs/en/plugins

---

## Translation Principles

1. **Adapters are thin and deterministic:** Translation logic should be simple mappings with minimal business logic
2. **Core owns behavior:** All workflow orchestration logic lives in the core
3. **Bidirectional mapping:** Events flow platform → core, actions flow core → platform
4. **Type safety:** All translations must preserve type safety and validate schemas
5. **Error mapping:** Platform errors must map to standard core error types

---

## OpenCode Adapter

### OpenCode Event → Core Event Mapping

| OpenCode Event | Core Event | Translation Notes |
|----------------|------------|-------------------|
| `onMessage(message)` | Trigger detection request | Extract message text, session context |
| `onFileOpen(file)` | Session context update | Add file to `sessionContext.recentFiles` |
| `onFileChange(file)` | Session context update | Update `sessionContext.recentFiles` |
| `onProjectOpen(project)` | Session context initialization | Set `sessionContext.cwd`, `isGitRepo` |
| `onToolInvoke(tool, params)` | Action execution request | Map tool name and params to `WorkflowAction` |
| `onToolResult(tool, result)` | Action execution result | Map result to `ActionExecutionResult` |

### Event Translation Examples

#### onMessage → Trigger Detection

**OpenCode Event:**
```typescript
interface OnMessageEvent {
  messageId: string;
  content: string;
  userId: string;
  timestamp: number;
  metadata: {
    cwd: string;
    activeFile?: string;
  };
}
```

**Core Translation:**
```typescript
function translateMessageEvent(event: OnMessageEvent): DetectionRequest {
  return {
    message: event.content,
    sessionContext: {
      cwd: event.metadata.cwd,
      recentFiles: event.metadata.activeFile ? [event.metadata.activeFile] : [],
      recentTopics: [], // Derived from message history if available
    },
    correlationId: generateCorrelationId(),
    userId: event.userId,
  };
}
```

---

#### onProjectOpen → Session Context Initialization

**OpenCode Event:**
```typescript
interface OnProjectOpenEvent {
  projectPath: string;
  projectName: string;
  isGitRepo: boolean;
}
```

**Core Translation:**
```typescript
function translateProjectOpenEvent(event: OnProjectOpenEvent): SessionContext {
  return {
    cwd: event.projectPath,
    isGitRepo: event.isGitRepo,
    platform: 'opencode',
    platformVersion: getOpenCodeVersion(),
  };
}
```

---

### Core Action → OpenCode Tool Mapping

| Core Action Type | OpenCode Tool | Parameter Mapping |
|------------------|---------------|-------------------|
| `read` | `mcp_read` | `filePath` → `filePath` |
| `write` | `mcp_write` | `filePath`, `content` → `filePath`, `content` |
| `bash` | `mcp_bash` | `command`, `workdir?` → `command`, `workdir` |
| `grep` | `mcp_grep` | `pattern`, `path?` → `pattern`, `path` |
| `glob` | `mcp_glob` | `pattern`, `path?` → `pattern`, `path` |
| `edit` | `mcp_edit` | `filePath`, `oldString`, `newString` → params |

### Action Translation Examples

#### Core Action (read) → OpenCode Tool (mcp_read)

**Core Action:**
```typescript
const action: WorkflowAction = {
  type: 'read',
  description: 'Read calculator source file',
  params: {
    filePath: './src/calculator.ts',
  },
};
```

**OpenCode Tool Invocation:**
```typescript
async function executeReadAction(
  action: WorkflowAction,
  context: ActionExecutionContext
): Promise<ActionExecutionResult> {
  // Validate params
  const { filePath } = action.params as { filePath: string };
  
  // Call OpenCode tool
  const result = await opencode.tools.read({
    filePath: resolvePath(context.context.environment.cwd, filePath),
    offset: 0,
    limit: 2000,
  });
  
  // Translate response
  return {
    executionId: generateUUID(),
    success: true,
    data: {
      filePath: result.filePath,
      content: result.content,
    },
    durationMs: result.durationMs,
    metadata: {
      tool: 'mcp_read',
      byteSize: result.content.length,
    },
  };
}
```

---

#### Core Action (write) → OpenCode Tool (mcp_write)

**Core Action:**
```typescript
const action: WorkflowAction = {
  type: 'write',
  description: 'Write test file',
  params: {
    filePath: './src/calculator.test.ts',
    content: 'import { Calculator } from "./calculator";\n\n...',
  },
};
```

**OpenCode Tool Invocation:**
```typescript
async function executeWriteAction(
  action: WorkflowAction,
  context: ActionExecutionContext
): Promise<ActionExecutionResult> {
  const { filePath, content } = action.params as {
    filePath: string;
    content: string;
  };
  
  const result = await opencode.tools.write({
    filePath: resolvePath(context.context.environment.cwd, filePath),
    content,
  });
  
  return {
    executionId: generateUUID(),
    success: true,
    data: { filePath: result.filePath },
    durationMs: result.durationMs,
    metadata: {
      tool: 'mcp_write',
      byteSize: content.length,
    },
  };
}
```

---

#### Core Action (bash) → OpenCode Tool (mcp_bash)

**Core Action:**
```typescript
const action: WorkflowAction = {
  type: 'bash',
  description: 'Run test suite',
  params: {
    command: 'npm test',
    timeoutMs: 60000,
  },
};
```

**OpenCode Tool Invocation:**
```typescript
async function executeBashAction(
  action: WorkflowAction,
  context: ActionExecutionContext
): Promise<ActionExecutionResult> {
  const { command, timeoutMs } = action.params as {
    command: string;
    timeoutMs?: number;
  };
  
  try {
    const result = await opencode.tools.bash({
      command,
      description: action.description,
      timeout: timeoutMs || context.timeoutMs,
      workdir: context.context.environment.cwd,
    });
    
    return {
      executionId: generateUUID(),
      success: result.exitCode === 0,
      data: {
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
      },
      durationMs: result.durationMs,
      error: result.exitCode !== 0 ? {
        type: 'COMMAND_FAILED',
        message: `Command exited with code ${result.exitCode}`,
        retryable: false,
      } : undefined,
      metadata: {
        tool: 'mcp_bash',
      },
    };
  } catch (error) {
    return {
      executionId: generateUUID(),
      success: false,
      error: {
        type: 'EXECUTION_ERROR',
        message: error.message,
        stack: error.stack,
        retryable: true,
      },
      durationMs: 0,
      metadata: {
        tool: 'mcp_bash',
      },
    };
  }
}
```

---

### OpenCode Response → Core Result Translation

**OpenCode Tool Result:**
```typescript
interface OpenCodeToolResult {
  success: boolean;
  data?: unknown;
  error?: {
    message: string;
    code?: string;
    stack?: string;
  };
  durationMs: number;
}
```

**Core Result Translation:**
```typescript
function translateOpenCodeResult(
  opencodeResult: OpenCodeToolResult,
  action: WorkflowAction
): ActionExecutionResult {
  return {
    executionId: generateUUID(),
    success: opencodeResult.success,
    data: opencodeResult.data,
    error: opencodeResult.error ? {
      type: mapOpenCodeErrorType(opencodeResult.error.code),
      message: opencodeResult.error.message,
      stack: opencodeResult.error.stack,
      retryable: isRetryableError(opencodeResult.error.code),
    } : undefined,
    durationMs: opencodeResult.durationMs,
    metadata: {
      tool: `mcp_${action.type}`,
    },
  };
}

function mapOpenCodeErrorType(code?: string): string {
  const errorMap: Record<string, string> = {
    'ENOENT': 'FILE_NOT_FOUND',
    'EACCES': 'PERMISSION_DENIED',
    'TIMEOUT': 'TIMEOUT',
    'NETWORK_ERROR': 'NETWORK_ERROR',
  };
  return errorMap[code || 'UNKNOWN'] || 'EXECUTION_ERROR';
}

function isRetryableError(code?: string): boolean {
  const retryableErrors = ['TIMEOUT', 'NETWORK_ERROR', 'EBUSY'];
  return retryableErrors.includes(code || '');
}
```

---

### OpenCode Context Injection

OpenCode plugins can inject context directly into the LLM prompt.

**Mechanism:**
1. Core resolves `ContextEnvelope`
2. Adapter formats context for OpenCode
3. OpenCode injects into system prompt

**Context Injection Format:**
```typescript
function injectContextToOpenCode(context: ContextEnvelope): string {
  const parts: string[] = [];
  
  // Hints
  if (context.resolvedHints.length > 0) {
    parts.push('## Context Hints');
    context.resolvedHints.forEach(hint => {
      parts.push(`- ${hint}`);
    });
  }
  
  // Constraints
  if (context.resolvedConstraints.length > 0) {
    parts.push('\n## Constraints');
    context.resolvedConstraints.forEach(constraint => {
      parts.push(`- ${constraint}`);
    });
  }
  
  // Files
  if (context.resolvedFiles.length > 0) {
    parts.push('\n## Reference Files');
    context.resolvedFiles.forEach(file => {
      parts.push(`\n### ${file.path}`);
      parts.push('```');
      parts.push(file.content);
      parts.push('```');
    });
  }
  
  return parts.join('\n');
}
```

**OpenCode API Call:**
```typescript
await opencode.context.inject({
  content: injectContextToOpenCode(contextEnvelope),
  priority: 'high', // Injected before user message
  scope: 'session', // Available for entire session
});
```

---

## Claude Adapter

### Claude Event → Core Event Mapping

Claude Code plugins use a different event model. The main integration point is through MCP tools.

| Claude Event | Core Event | Translation Notes |
|--------------|------------|-------------------|
| Agent invocation | Trigger detection via MCP `ability_detect` | Agent calls MCP tool directly |
| Tool call (agent action) | Action authorization via MCP `workflow_authorize_action` | Agent must check policy before executing |
| Tool result | Action result via MCP `workflow_record_step` | Agent reports result back to MCP |

### Claude Agent → MCP Tool Flow

Claude agents call MCP tools synchronously.

**Example: Ability Detection**

**Claude Agent Code:**
```typescript
// In agent.ts
export async function run(context: AgentContext) {
  const userMessage = context.message;
  
  // Call MCP tool to detect ability
  const detection = await context.mcp.callTool('ability_detect', {
    message: userMessage,
    sessionContext: {
      cwd: context.environment.cwd,
      recentFiles: context.environment.recentFiles,
    },
    maxCandidates: 3,
    minConfidence: 0.5,
  });
  
  const candidates = JSON.parse(detection.content[0].text);
  
  if (candidates.candidates.length === 0) {
    return { message: 'No matching ability found.' };
  }
  
  const ability = candidates.candidates[0];
  
  // Proceed with workflow initialization
  // ...
}
```

---

### Core Action → Claude MCP Tool Mapping

Claude agents use the same MCP tools but through a different invocation mechanism.

| Core Action Type | Claude MCP Tool | Translation |
|------------------|-----------------|-------------|
| Workflow planning | `workflow_init` | Initialize workflow via MCP |
| Policy check | `workflow_authorize_action` | Check before executing any action |
| Action execution | Native Claude tools (mcp_read, etc.) | Execute through Claude's tool system |
| Result recording | `workflow_record_step` | Report result to MCP |

### Action Translation Examples

#### Core Workflow Init → Claude MCP Tool

**Core Request:**
```typescript
{
  abilityId: 'testing-assistant',
  abilityVersion: '1.0.0',
  sessionId: 'session-456',
  triggerMessage: 'Write tests',
  confidenceScore: 0.92,
  idempotencyKey: 'session-456:workflow_init:1707825600000',
}
```

**Claude Agent MCP Call:**
```typescript
const workflowInit = await context.mcp.callTool('workflow_init', {
  abilityId: 'testing-assistant',
  abilityVersion: '1.0.0',
  sessionId: context.sessionId,
  triggerMessage: context.message,
  confidenceScore: 0.92,
  idempotencyKey: `${context.sessionId}:workflow_init:${Date.now()}`,
});

const { workflowId, plan } = JSON.parse(workflowInit.content[0].text);
```

---

#### Core Action Authorization → Claude MCP Tool

**Core Request:**
```typescript
{
  workflowId: 'workflow-789',
  stepId: 'analyze',
  action: {
    type: 'read',
    description: 'Read calculator file',
    params: { filePath: './src/calculator.ts' },
  },
  correlationId: 'cor_123',
}
```

**Claude Agent MCP Call:**
```typescript
// Before executing any action, authorize it
const authorization = await context.mcp.callTool('workflow_authorize_action', {
  workflowId: workflowId,
  stepId: 'analyze',
  action: {
    type: 'read',
    description: 'Read calculator file',
    params: { filePath: './src/calculator.ts' },
  },
  correlationId: context.correlationId,
});

const authResult = JSON.parse(authorization.content[0].text);

if (authResult.decision !== 'allow') {
  // BLOCKED - surface error
  throw new Error(
    `Action blocked: ${authResult.violations[0].message}`
  );
}

// Proceed with action execution
const fileContent = await context.tools.read({
  filePath: './src/calculator.ts',
});
```

---

#### Core Action Result → Claude MCP Tool

**Core Result:**
```typescript
{
  stepId: 'analyze',
  status: 'completed',
  startedAt: '2026-02-13T10:00:00Z',
  completedAt: '2026-02-13T10:00:15Z',
  durationMs: 15000,
  retryAttempts: 0,
  outputSummary: 'Successfully read calculator.ts',
}
```

**Claude Agent MCP Call:**
```typescript
// After executing action, record result
await context.mcp.callTool('workflow_record_step', {
  workflowId: workflowId,
  stepResult: {
    stepId: 'analyze',
    status: 'completed',
    startedAt: stepStartTime.toISOString(),
    completedAt: new Date().toISOString(),
    durationMs: Date.now() - stepStartTime.getTime(),
    retryAttempts: 0,
    outputSummary: 'Successfully read calculator.ts',
  },
  idempotencyKey: `${workflowId}:step:analyze:${Date.now()}`,
});
```

---

### Claude Response → Core Result Translation

MCP responses are JSON strings that must be parsed.

**MCP Response Format:**
```typescript
interface MCPToolResponse {
  content: Array<{
    type: 'text';
    text: string; // JSON-serialized result
  }>;
  isError: boolean;
}
```

**Translation:**
```typescript
function parseMCPResponse<T>(response: MCPToolResponse): T {
  if (response.isError) {
    const errorData = JSON.parse(response.content[0].text);
    throw new Error(errorData.message || 'MCP tool error');
  }
  
  return JSON.parse(response.content[0].text) as T;
}

// Usage
const authResult: PolicyDecisionResult = parseMLCPResponse(
  await context.mcp.callTool('workflow_authorize_action', { ... })
);
```

---

### Claude Context Injection

Claude agents receive context through the ability definition loaded by the MCP server.

**Mechanism:**
1. MCP server resolves `ContextEnvelope` via `ability_get_context`
2. Agent receives context and injects into LLM system prompt
3. Agent uses context hints/constraints during execution

**Context Injection in Agent:**
```typescript
export async function run(context: AgentContext) {
  // Get context from MCP
  const contextResponse = await context.mcp.callTool('ability_get_context', {
    abilityId: 'testing-assistant',
    abilityVersion: '1.0.0',
    sessionId: context.sessionId,
    environment: {
      cwd: context.environment.cwd,
      isGitRepo: context.environment.isGitRepo,
      platform: 'darwin',
    },
  });
  
  const contextEnvelope = JSON.parse(contextResponse.content[0].text);
  
  // Format for system prompt
  const systemPrompt = formatContextForClaude(contextEnvelope);
  
  // Use in agent execution
  const response = await context.llm.generate({
    systemPrompt,
    userMessage: context.message,
  });
  
  // ...
}

function formatContextForClaude(context: ContextEnvelope): string {
  const parts: string[] = [];
  
  // Add hints
  if (context.resolvedHints.length > 0) {
    parts.push('Context Hints:');
    context.resolvedHints.forEach(hint => parts.push(`- ${hint}`));
  }
  
  // Add constraints
  if (context.resolvedConstraints.length > 0) {
    parts.push('\nConstraints:');
    context.resolvedConstraints.forEach(c => parts.push(`- ${c}`));
  }
  
  // Add files (truncated if too large)
  if (context.resolvedFiles.length > 0) {
    parts.push('\nReference Files:');
    context.resolvedFiles.forEach(file => {
      parts.push(`\n${file.path}:`);
      parts.push(file.content.substring(0, 5000)); // Truncate
    });
  }
  
  return parts.join('\n');
}
```

---

## Error Translation

### OpenCode Error → Core Error

**OpenCode Error Codes:**
- `ENOENT` → `FILE_NOT_FOUND`
- `EACCES` → `PERMISSION_DENIED`
- `TIMEOUT` → `TIMEOUT`
- `EBUSY` → `RESOURCE_UNAVAILABLE`

**Translation Function:**
```typescript
function translateOpenCodeError(error: OpenCodeError): ExecutionError {
  return {
    type: mapOpenCodeErrorType(error.code),
    message: error.message,
    stack: error.stack,
    retryable: isRetryableError(error.code),
  };
}
```

---

### MCP Error → Core Error

**MCP Error Codes:**
- `-32000` → `ABILITY_NOT_FOUND`
- `-32001` → `WORKFLOW_NOT_FOUND`
- `-32002` → `POLICY_VIOLATION`
- `-32003` → `STATE_TRANSITION_ERROR`

**Translation Function:**
```typescript
function translateMCPError(mcpError: MCPError): ExecutionError {
  const typeMap: Record<number, string> = {
    [-32000]: 'ABILITY_NOT_FOUND',
    [-32001]: 'WORKFLOW_NOT_FOUND',
    [-32002]: 'POLICY_VIOLATION',
    [-32003]: 'STATE_TRANSITION_ERROR',
    [-32005]: 'LOCK_ACQUISITION_FAILED',
  };
  
  return {
    type: typeMap[mcpError.code] || 'EXECUTION_ERROR',
    message: mcpError.message,
    retryable: mcpError.data?.retryable || false,
  };
}
```

---

## Platform Capability Detection

Both adapters must detect platform capabilities and pass to core.

### OpenCode Capabilities

```typescript
async function detectOpenCodeCapabilities(): Promise<PlatformCapabilities> {
  const tools = await opencode.tools.list();
  
  return {
    availableTools: tools.map(t => t.name),
    filesystemAccess: true,
    networkAccess: await checkNetworkAccess(),
    canExecute: true,
    platform: 'opencode',
    platformVersion: opencode.version,
  };
}
```

### Claude Capabilities

```typescript
async function detectClaudeCapabilities(
  context: AgentContext
): Promise<PlatformCapabilities> {
  return {
    availableTools: context.tools.available(),
    filesystemAccess: true,
    networkAccess: false, // Claude typically runs sandboxed
    canExecute: true,
    platform: 'claude',
    platformVersion: context.platformVersion,
  };
}
```

---

## Validation Criteria

### Mapping Completeness
- [ ] All OpenCode events have core mappings
- [ ] All Claude MCP calls have core mappings
- [ ] All core actions map to platform tools
- [ ] Error codes map bidirectionally

### Translation Accuracy
- [ ] Type safety preserved
- [ ] No data loss in translation
- [ ] Validation schemas match

### Example Coverage
- [ ] At least 3 examples per platform
- [ ] Examples show realistic usage
- [ ] Error cases included

### Integration Testing
- [ ] OpenCode adapter passes integration tests
- [ ] Claude adapter passes integration tests
- [ ] Cross-platform parity verified
