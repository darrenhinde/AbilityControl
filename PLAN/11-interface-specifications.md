# Interface Specifications

## Purpose

This document provides complete TypeScript interface definitions for all core types in the ability-control system. Each interface includes Zod schemas for runtime validation and example instances to clarify usage.

## Related documents

- [02-architecture-and-packages.md](./02-architecture-and-packages.md) - Package structure and responsibilities
- [03-context-actions-and-state.md](./03-context-actions-and-state.md) - Context and state flow requirements
- [04-reliability-and-safety.md](./04-reliability-and-safety.md) - Safety and validation requirements

---

## Core Interfaces

### 1. AbilityDefinition

The canonical schema for defining an ability with its metadata, triggers, context, workflow, and policies.

#### TypeScript Interface

```typescript
import { z } from 'zod';

/**
 * Execution mode for the ability workflow
 */
export enum ExecutionMode {
  /** Step order is enforced, out-of-order actions blocked */
  STRICT = 'strict',
  /** Preferred order with policy-driven exceptions */
  FLEXIBLE = 'flexible',
  /** Advisory guidance only, no hard blocking */
  SUGGESTIVE = 'suggestive',
}

/**
 * Context loading condition
 */
export interface ContextCondition {
  /** Predicate type: 'file_exists', 'env_var', 'tool_available', etc. */
  type: string;
  /** Parameters for the predicate */
  params: Record<string, unknown>;
}

/**
 * Context item with optional conditional loading
 */
export interface ContextItem {
  /** Type: 'file', 'hint', 'constraint', 'tool' */
  type: 'file' | 'hint' | 'constraint' | 'tool';
  /** Value: file path, hint text, constraint text, or tool name */
  value: string;
  /** Optional condition for loading this context */
  when?: ContextCondition;
  /** Loading priority: 'always' or 'conditional' */
  priority: 'always' | 'conditional';
}

/**
 * Workflow step definition
 */
export interface WorkflowStep {
  /** Unique step identifier within the workflow */
  id: string;
  /** Human-readable step name */
  name: string;
  /** Step description for clarity */
  description: string;
  /** Preconditions that must be met before this step can execute */
  preconditions: string[];
  /** Actions to execute in this step */
  actions: WorkflowAction[];
  /** Postconditions that must be satisfied for step completion */
  postconditions: string[];
  /** Optional timeout in milliseconds */
  timeoutMs?: number;
  /** Optional retry policy */
  retry?: RetryPolicy;
  /** Optional rollback handler reference */
  rollbackHandler?: string;
}

/**
 * Action within a workflow step
 */
export interface WorkflowAction {
  /** Action type: 'read', 'write', 'bash', 'grep', etc. */
  type: string;
  /** Action description */
  description: string;
  /** Parameters for the action */
  params: Record<string, unknown>;
  /** Optional validation rules for action output */
  validation?: ValidationRule[];
}

/**
 * Retry policy for step execution
 */
export interface RetryPolicy {
  /** Maximum number of retry attempts */
  maxAttempts: number;
  /** Initial delay in milliseconds */
  initialDelayMs: number;
  /** Backoff multiplier (exponential) */
  backoffMultiplier: number;
  /** Maximum delay cap in milliseconds */
  maxDelayMs: number;
  /** Error types that should trigger retry */
  retryableErrors: string[];
}

/**
 * Validation rule for action outputs
 */
export interface ValidationRule {
  /** Validation type: 'regex', 'json_schema', 'custom' */
  type: string;
  /** Rule parameters */
  params: Record<string, unknown>;
  /** Error message if validation fails */
  errorMessage: string;
}

/**
 * Rollback handler specification
 */
export interface RollbackHandler {
  /** Unique handler identifier */
  id: string;
  /** Handler description */
  description: string;
  /** Actions to execute for rollback (in reverse order) */
  actions: WorkflowAction[];
  /** Whether rollback failure should block or warn */
  failureMode: 'block' | 'warn';
}

/**
 * Complete ability definition
 */
export interface AbilityDefinition {
  /** Unique ability identifier (kebab-case) */
  id: string;
  /** Semantic version */
  version: string;
  /** Human-readable name */
  name: string;
  /** Ability description */
  description: string;
  /** Trigger patterns for intent matching */
  triggers: TriggerPattern[];
  /** Execution mode */
  mode: ExecutionMode;
  /** Context items to load */
  context: ContextItem[];
  /** Workflow steps */
  workflow: WorkflowStep[];
  /** Rollback handlers */
  rollbackHandlers?: RollbackHandler[];
  /** Policy constraints */
  policy: PolicyConstraints;
  /** Metadata (author, tags, etc.) */
  metadata: Record<string, unknown>;
}

/**
 * Trigger pattern for intent matching
 */
export interface TriggerPattern {
  /** Pattern type: 'keyword', 'regex', 'semantic' */
  type: 'keyword' | 'regex' | 'semantic';
  /** Pattern value */
  pattern: string;
  /** Confidence weight (0-1) */
  weight: number;
  /** Optional context requirement */
  requiresContext?: string[];
}

/**
 * Policy constraints for the ability
 */
export interface PolicyConstraints {
  /** Allowed tools */
  allowedTools?: string[];
  /** Denied tools */
  deniedTools?: string[];
  /** Path restrictions */
  pathRestrictions?: {
    allowed?: string[];
    denied?: string[];
  };
  /** Token budget limits */
  tokenLimits?: {
    maxContextTokens?: number;
    maxOutputTokens?: number;
  };
  /** Secret redaction patterns */
  redactionPatterns?: string[];
  /** Required capabilities */
  requiredCapabilities?: string[];
}
```

#### Zod Schema

```typescript
import { z } from 'zod';

export const ExecutionModeSchema = z.enum(['strict', 'flexible', 'suggestive']);

export const ContextConditionSchema = z.object({
  type: z.string(),
  params: z.record(z.unknown()),
});

export const ContextItemSchema = z.object({
  type: z.enum(['file', 'hint', 'constraint', 'tool']),
  value: z.string(),
  when: ContextConditionSchema.optional(),
  priority: z.enum(['always', 'conditional']),
});

export const ValidationRuleSchema = z.object({
  type: z.string(),
  params: z.record(z.unknown()),
  errorMessage: z.string(),
});

export const WorkflowActionSchema = z.object({
  type: z.string(),
  description: z.string(),
  params: z.record(z.unknown()),
  validation: z.array(ValidationRuleSchema).optional(),
});

export const RetryPolicySchema = z.object({
  maxAttempts: z.number().int().positive(),
  initialDelayMs: z.number().int().positive(),
  backoffMultiplier: z.number().positive(),
  maxDelayMs: z.number().int().positive(),
  retryableErrors: z.array(z.string()),
});

export const WorkflowStepSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  preconditions: z.array(z.string()),
  actions: z.array(WorkflowActionSchema),
  postconditions: z.array(z.string()),
  timeoutMs: z.number().int().positive().optional(),
  retry: RetryPolicySchema.optional(),
  rollbackHandler: z.string().optional(),
});

export const RollbackHandlerSchema = z.object({
  id: z.string(),
  description: z.string(),
  actions: z.array(WorkflowActionSchema),
  failureMode: z.enum(['block', 'warn']),
});

export const TriggerPatternSchema = z.object({
  type: z.enum(['keyword', 'regex', 'semantic']),
  pattern: z.string(),
  weight: z.number().min(0).max(1),
  requiresContext: z.array(z.string()).optional(),
});

export const PolicyConstraintsSchema = z.object({
  allowedTools: z.array(z.string()).optional(),
  deniedTools: z.array(z.string()).optional(),
  pathRestrictions: z.object({
    allowed: z.array(z.string()).optional(),
    denied: z.array(z.string()).optional(),
  }).optional(),
  tokenLimits: z.object({
    maxContextTokens: z.number().int().positive().optional(),
    maxOutputTokens: z.number().int().positive().optional(),
  }).optional(),
  redactionPatterns: z.array(z.string()).optional(),
  requiredCapabilities: z.array(z.string()).optional(),
});

export const AbilityDefinitionSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  name: z.string(),
  description: z.string(),
  triggers: z.array(TriggerPatternSchema).min(1),
  mode: ExecutionModeSchema,
  context: z.array(ContextItemSchema),
  workflow: z.array(WorkflowStepSchema).min(1),
  rollbackHandlers: z.array(RollbackHandlerSchema).optional(),
  policy: PolicyConstraintsSchema,
  metadata: z.record(z.unknown()),
});
```

#### Example Instance

```typescript
const testingAssistantAbility: AbilityDefinition = {
  id: 'testing-assistant',
  version: '1.0.0',
  name: 'Testing Assistant',
  description: 'Helps write tests following best practices',
  triggers: [
    {
      type: 'keyword',
      pattern: 'write tests',
      weight: 0.9,
    },
    {
      type: 'keyword',
      pattern: 'test coverage',
      weight: 0.8,
    },
    {
      type: 'semantic',
      pattern: 'testing and validation',
      weight: 0.7,
    },
  ],
  mode: ExecutionMode.FLEXIBLE,
  context: [
    {
      type: 'file',
      value: './docs/testing-guide.md',
      priority: 'always',
    },
    {
      type: 'hint',
      value: 'Use AAA (Arrange-Act-Assert) or Given-When-Then patterns',
      priority: 'always',
    },
    {
      type: 'constraint',
      value: 'Write descriptive test names that explain what is being tested',
      priority: 'always',
    },
    {
      type: 'tool',
      value: 'bash',
      priority: 'conditional',
      when: {
        type: 'file_exists',
        params: { path: 'package.json' },
      },
    },
  ],
  workflow: [
    {
      id: 'analyze',
      name: 'Analyze Code',
      description: 'Read and analyze the code to be tested',
      preconditions: [],
      actions: [
        {
          type: 'read',
          description: 'Read the source file',
          params: { tool: 'mcp_read' },
        },
      ],
      postconditions: ['code_read', 'structure_understood'],
      timeoutMs: 30000,
    },
    {
      id: 'plan',
      name: 'Plan Tests',
      description: 'Identify test cases and strategy',
      preconditions: ['code_read'],
      actions: [
        {
          type: 'analyze',
          description: 'Identify test scenarios',
          params: {},
        },
      ],
      postconditions: ['test_cases_identified'],
    },
    {
      id: 'implement',
      name: 'Implement Tests',
      description: 'Write test code',
      preconditions: ['test_cases_identified'],
      actions: [
        {
          type: 'write',
          description: 'Write test file',
          params: { tool: 'mcp_write' },
          validation: [
            {
              type: 'regex',
              params: { pattern: '^(test|describe|it)\\(' },
              errorMessage: 'Test file must contain test definitions',
            },
          ],
        },
      ],
      postconditions: ['tests_written'],
      rollbackHandler: 'cleanup-test-files',
    },
    {
      id: 'verify',
      name: 'Run Tests',
      description: 'Execute tests to verify they pass',
      preconditions: ['tests_written'],
      actions: [
        {
          type: 'bash',
          description: 'Run test suite',
          params: { command: 'npm test' },
        },
      ],
      postconditions: ['tests_passing'],
      retry: {
        maxAttempts: 2,
        initialDelayMs: 1000,
        backoffMultiplier: 2,
        maxDelayMs: 5000,
        retryableErrors: ['TIMEOUT', 'NETWORK_ERROR'],
      },
    },
  ],
  rollbackHandlers: [
    {
      id: 'cleanup-test-files',
      description: 'Remove created test files on failure',
      actions: [
        {
          type: 'bash',
          description: 'Delete test file',
          params: { command: 'rm -f {{test_file_path}}' },
        },
      ],
      failureMode: 'warn',
    },
  ],
  policy: {
    allowedTools: ['mcp_read', 'mcp_write', 'mcp_bash', 'mcp_grep'],
    pathRestrictions: {
      allowed: ['**/*.test.ts', '**/*.spec.ts', '**/tests/**'],
      denied: ['**/node_modules/**', '**/.git/**'],
    },
    tokenLimits: {
      maxContextTokens: 50000,
      maxOutputTokens: 10000,
    },
    requiredCapabilities: ['read', 'write', 'execute'],
  },
  metadata: {
    author: 'ability-control',
    tags: ['testing', 'quality', 'best-practices'],
    category: 'development',
  },
};
```

---

### 2. WorkflowPlan

The execution plan for a workflow, including resolved steps, dependencies, and execution order.

#### TypeScript Interface

```typescript
/**
 * Resolved workflow plan ready for execution
 */
export interface WorkflowPlan {
  /** Unique plan identifier */
  planId: string;
  /** Ability ID this plan is for */
  abilityId: string;
  /** Ability version */
  abilityVersion: string;
  /** Execution mode */
  mode: ExecutionMode;
  /** Resolved workflow steps in execution order */
  steps: ResolvedWorkflowStep[];
  /** Step dependency graph */
  dependencies: StepDependencyGraph;
  /** Estimated total duration in milliseconds */
  estimatedDurationMs: number;
  /** Plan creation timestamp */
  createdAt: Date;
  /** Plan metadata */
  metadata: {
    triggerMessage: string;
    confidenceScore: number;
    userId?: string;
  };
}

/**
 * Resolved workflow step with computed dependencies
 */
export interface ResolvedWorkflowStep {
  /** Step ID from workflow definition */
  stepId: string;
  /** Step name */
  name: string;
  /** Step description */
  description: string;
  /** Resolved preconditions */
  preconditions: ResolvedCondition[];
  /** Actions to execute */
  actions: WorkflowAction[];
  /** Resolved postconditions */
  postconditions: ResolvedCondition[];
  /** Step order index (0-based) */
  orderIndex: number;
  /** Dependencies (step IDs that must complete first) */
  dependsOn: string[];
  /** Timeout configuration */
  timeoutMs: number;
  /** Retry configuration */
  retry?: RetryPolicy;
  /** Rollback handler ID */
  rollbackHandler?: string;
}

/**
 * Resolved condition with evaluation metadata
 */
export interface ResolvedCondition {
  /** Condition expression */
  expression: string;
  /** Condition type: 'state_check', 'file_exists', 'output_validation' */
  type: string;
  /** Required for step to proceed */
  required: boolean;
  /** Evaluation parameters */
  params: Record<string, unknown>;
}

/**
 * Step dependency graph
 */
export interface StepDependencyGraph {
  /** Adjacency list: stepId -> dependent step IDs */
  edges: Map<string, string[]>;
  /** Topologically sorted step IDs */
  executionOrder: string[];
  /** Critical path step IDs */
  criticalPath: string[];
}
```

#### Zod Schema

```typescript
export const ResolvedConditionSchema = z.object({
  expression: z.string(),
  type: z.string(),
  required: z.boolean(),
  params: z.record(z.unknown()),
});

export const ResolvedWorkflowStepSchema = z.object({
  stepId: z.string(),
  name: z.string(),
  description: z.string(),
  preconditions: z.array(ResolvedConditionSchema),
  actions: z.array(WorkflowActionSchema),
  postconditions: z.array(ResolvedConditionSchema),
  orderIndex: z.number().int().nonnegative(),
  dependsOn: z.array(z.string()),
  timeoutMs: z.number().int().positive(),
  retry: RetryPolicySchema.optional(),
  rollbackHandler: z.string().optional(),
});

export const StepDependencyGraphSchema = z.object({
  edges: z.map(z.string(), z.array(z.string())),
  executionOrder: z.array(z.string()),
  criticalPath: z.array(z.string()),
});

export const WorkflowPlanSchema = z.object({
  planId: z.string().uuid(),
  abilityId: z.string(),
  abilityVersion: z.string(),
  mode: ExecutionModeSchema,
  steps: z.array(ResolvedWorkflowStepSchema).min(1),
  dependencies: StepDependencyGraphSchema,
  estimatedDurationMs: z.number().int().nonnegative(),
  createdAt: z.date(),
  metadata: z.object({
    triggerMessage: z.string(),
    confidenceScore: z.number().min(0).max(1),
    userId: z.string().optional(),
  }),
});
```

#### Example Instance

```typescript
const testingAssistantPlan: WorkflowPlan = {
  planId: '550e8400-e29b-41d4-a716-446655440000',
  abilityId: 'testing-assistant',
  abilityVersion: '1.0.0',
  mode: ExecutionMode.FLEXIBLE,
  steps: [
    {
      stepId: 'analyze',
      name: 'Analyze Code',
      description: 'Read and analyze the code to be tested',
      preconditions: [],
      actions: [
        {
          type: 'read',
          description: 'Read the source file',
          params: { tool: 'mcp_read', filePath: './src/calculator.ts' },
        },
      ],
      postconditions: [
        {
          expression: 'code_read === true',
          type: 'state_check',
          required: true,
          params: { stateKey: 'code_read' },
        },
      ],
      orderIndex: 0,
      dependsOn: [],
      timeoutMs: 30000,
    },
    {
      stepId: 'plan',
      name: 'Plan Tests',
      description: 'Identify test cases and strategy',
      preconditions: [
        {
          expression: 'code_read === true',
          type: 'state_check',
          required: true,
          params: { stateKey: 'code_read' },
        },
      ],
      actions: [
        {
          type: 'analyze',
          description: 'Identify test scenarios',
          params: {},
        },
      ],
      postconditions: [
        {
          expression: 'test_cases_identified === true',
          type: 'state_check',
          required: true,
          params: { stateKey: 'test_cases_identified' },
        },
      ],
      orderIndex: 1,
      dependsOn: ['analyze'],
      timeoutMs: 30000,
    },
    {
      stepId: 'implement',
      name: 'Implement Tests',
      description: 'Write test code',
      preconditions: [
        {
          expression: 'test_cases_identified === true',
          type: 'state_check',
          required: true,
          params: { stateKey: 'test_cases_identified' },
        },
      ],
      actions: [
        {
          type: 'write',
          description: 'Write test file',
          params: {
            tool: 'mcp_write',
            filePath: './src/calculator.test.ts',
          },
          validation: [
            {
              type: 'regex',
              params: { pattern: '^(test|describe|it)\\(' },
              errorMessage: 'Test file must contain test definitions',
            },
          ],
        },
      ],
      postconditions: [
        {
          expression: 'tests_written === true',
          type: 'state_check',
          required: true,
          params: { stateKey: 'tests_written' },
        },
      ],
      orderIndex: 2,
      dependsOn: ['plan'],
      timeoutMs: 60000,
      rollbackHandler: 'cleanup-test-files',
    },
  ],
  dependencies: {
    edges: new Map([
      ['analyze', ['plan']],
      ['plan', ['implement']],
      ['implement', []],
    ]),
    executionOrder: ['analyze', 'plan', 'implement'],
    criticalPath: ['analyze', 'plan', 'implement'],
  },
  estimatedDurationMs: 120000,
  createdAt: new Date('2026-02-13T10:00:00Z'),
  metadata: {
    triggerMessage: 'Write tests for the calculator module',
    confidenceScore: 0.92,
    userId: 'user-123',
  },
};
```

---

### 3. ExecutionPolicy

Policy decisions and constraints for workflow execution.

#### TypeScript Interface

```typescript
/**
 * Policy decision result
 */
export enum PolicyDecisionType {
  ALLOW = 'allow',
  DENY = 'deny',
  WARN = 'warn',
}

/**
 * Policy violation details
 */
export interface PolicyViolation {
  /** Violation type */
  type: string;
  /** Severity: 'error', 'warning', 'info' */
  severity: 'error' | 'warning' | 'info';
  /** Violation message */
  message: string;
  /** Violated rule identifier */
  ruleId: string;
  /** Context about the violation */
  context: Record<string, unknown>;
}

/**
 * Execution policy evaluation result
 */
export interface ExecutionPolicy {
  /** Policy evaluation ID */
  evaluationId: string;
  /** Workflow ID */
  workflowId: string;
  /** Step ID */
  stepId: string;
  /** Action being evaluated */
  action: WorkflowAction;
  /** Policy decision */
  decision: PolicyDecisionType;
  /** Violations found (if any) */
  violations: PolicyViolation[];
  /** Applied policy constraints */
  appliedConstraints: PolicyConstraints;
  /** Evaluation timestamp */
  evaluatedAt: Date;
  /** Evaluation duration in milliseconds */
  evaluationDurationMs: number;
  /** Override information (if policy was overridden) */
  override?: {
    reason: string;
    approvedBy: string;
    approvedAt: Date;
  };
}
```

#### Zod Schema

```typescript
export const PolicyDecisionTypeSchema = z.enum(['allow', 'deny', 'warn']);

export const PolicyViolationSchema = z.object({
  type: z.string(),
  severity: z.enum(['error', 'warning', 'info']),
  message: z.string(),
  ruleId: z.string(),
  context: z.record(z.unknown()),
});

export const ExecutionPolicySchema = z.object({
  evaluationId: z.string().uuid(),
  workflowId: z.string().uuid(),
  stepId: z.string(),
  action: WorkflowActionSchema,
  decision: PolicyDecisionTypeSchema,
  violations: z.array(PolicyViolationSchema),
  appliedConstraints: PolicyConstraintsSchema,
  evaluatedAt: z.date(),
  evaluationDurationMs: z.number().nonnegative(),
  override: z.object({
    reason: z.string(),
    approvedBy: z.string(),
    approvedAt: z.date(),
  }).optional(),
});
```

#### Example Instance

```typescript
const policyDecision: ExecutionPolicy = {
  evaluationId: '660e8400-e29b-41d4-a716-446655440000',
  workflowId: '550e8400-e29b-41d4-a716-446655440000',
  stepId: 'implement',
  action: {
    type: 'write',
    description: 'Write test file',
    params: {
      tool: 'mcp_write',
      filePath: './src/calculator.test.ts',
    },
  },
  decision: PolicyDecisionType.ALLOW,
  violations: [],
  appliedConstraints: {
    allowedTools: ['mcp_read', 'mcp_write', 'mcp_bash', 'mcp_grep'],
    pathRestrictions: {
      allowed: ['**/*.test.ts', '**/*.spec.ts', '**/tests/**'],
      denied: ['**/node_modules/**', '**/.git/**'],
    },
    tokenLimits: {
      maxContextTokens: 50000,
      maxOutputTokens: 10000,
    },
  },
  evaluatedAt: new Date('2026-02-13T10:01:30Z'),
  evaluationDurationMs: 5,
};
```

---

### 4. ContextEnvelope

The complete context package for a workflow execution.

#### TypeScript Interface

```typescript
/**
 * Context provenance tracking
 */
export interface ContextProvenance {
  /** Source type: 'ability', 'session', 'platform', 'user' */
  source: string;
  /** Source identifier */
  sourceId: string;
  /** Load timestamp */
  loadedAt: Date;
  /** Token count */
  tokenCount: number;
}

/**
 * Resolved context file
 */
export interface ResolvedContextFile {
  /** File path */
  path: string;
  /** File content */
  content: string;
  /** Token count */
  tokenCount: number;
  /** Provenance */
  provenance: ContextProvenance;
}

/**
 * Platform capabilities
 */
export interface PlatformCapabilities {
  /** Available tools */
  availableTools: string[];
  /** Filesystem access */
  filesystemAccess: boolean;
  /** Network access */
  networkAccess: boolean;
  /** Execution capabilities */
  canExecute: boolean;
  /** Platform identifier: 'opencode' | 'claude' */
  platform: string;
  /** Platform version */
  platformVersion: string;
}

/**
 * Complete context envelope for workflow execution
 */
export interface ContextEnvelope {
  /** Envelope ID */
  envelopeId: string;
  /** Ability ID */
  abilityId: string;
  /** Ability version */
  abilityVersion: string;
  /** Session ID */
  sessionId: string;
  /** Workflow ID */
  workflowId: string;
  /** Current step ID */
  stepId: string;
  /** Execution mode */
  mode: ExecutionMode;
  /** Resolved hints */
  resolvedHints: string[];
  /** Resolved files */
  resolvedFiles: ResolvedContextFile[];
  /** Resolved constraints */
  resolvedConstraints: string[];
  /** Platform capabilities */
  capabilities: PlatformCapabilities;
  /** Provenance tracking for all context items */
  provenance: Map<string, ContextProvenance>;
  /** Total token count */
  totalTokenCount: number;
  /** Creation timestamp */
  createdAt: Date;
  /** Environment metadata */
  environment: {
    cwd: string;
    isGitRepo: boolean;
    platform: string;
    platformVersion: string;
  };
}
```

#### Zod Schema

```typescript
export const ContextProvenanceSchema = z.object({
  source: z.string(),
  sourceId: z.string(),
  loadedAt: z.date(),
  tokenCount: z.number().int().nonnegative(),
});

export const ResolvedContextFileSchema = z.object({
  path: z.string(),
  content: z.string(),
  tokenCount: z.number().int().nonnegative(),
  provenance: ContextProvenanceSchema,
});

export const PlatformCapabilitiesSchema = z.object({
  availableTools: z.array(z.string()),
  filesystemAccess: z.boolean(),
  networkAccess: z.boolean(),
  canExecute: z.boolean(),
  platform: z.string(),
  platformVersion: z.string(),
});

export const ContextEnvelopeSchema = z.object({
  envelopeId: z.string().uuid(),
  abilityId: z.string(),
  abilityVersion: z.string(),
  sessionId: z.string().uuid(),
  workflowId: z.string().uuid(),
  stepId: z.string(),
  mode: ExecutionModeSchema,
  resolvedHints: z.array(z.string()),
  resolvedFiles: z.array(ResolvedContextFileSchema),
  resolvedConstraints: z.array(z.string()),
  capabilities: PlatformCapabilitiesSchema,
  provenance: z.map(z.string(), ContextProvenanceSchema),
  totalTokenCount: z.number().int().nonnegative(),
  createdAt: z.date(),
  environment: z.object({
    cwd: z.string(),
    isGitRepo: z.boolean(),
    platform: z.string(),
    platformVersion: z.string(),
  }),
});
```

#### Example Instance

```typescript
const contextEnvelope: ContextEnvelope = {
  envelopeId: '770e8400-e29b-41d4-a716-446655440000',
  abilityId: 'testing-assistant',
  abilityVersion: '1.0.0',
  sessionId: '880e8400-e29b-41d4-a716-446655440000',
  workflowId: '550e8400-e29b-41d4-a716-446655440000',
  stepId: 'analyze',
  mode: ExecutionMode.FLEXIBLE,
  resolvedHints: [
    'Use AAA (Arrange-Act-Assert) or Given-When-Then patterns',
    'Write descriptive test names that explain what is being tested',
  ],
  resolvedFiles: [
    {
      path: './docs/testing-guide.md',
      content: '# Testing Guide\n\n...',
      tokenCount: 1500,
      provenance: {
        source: 'ability',
        sourceId: 'testing-assistant',
        loadedAt: new Date('2026-02-13T10:00:00Z'),
        tokenCount: 1500,
      },
    },
  ],
  resolvedConstraints: [
    'Write descriptive test names that explain what is being tested',
    'Test both success and failure cases',
  ],
  capabilities: {
    availableTools: ['mcp_read', 'mcp_write', 'mcp_bash', 'mcp_grep', 'mcp_glob'],
    filesystemAccess: true,
    networkAccess: false,
    canExecute: true,
    platform: 'opencode',
    platformVersion: '1.2.0',
  },
  provenance: new Map([
    [
      'testing-guide.md',
      {
        source: 'ability',
        sourceId: 'testing-assistant',
        loadedAt: new Date('2026-02-13T10:00:00Z'),
        tokenCount: 1500,
      },
    ],
  ]),
  totalTokenCount: 2000,
  createdAt: new Date('2026-02-13T10:00:00Z'),
  environment: {
    cwd: '/Users/developer/project',
    isGitRepo: true,
    platform: 'darwin',
    platformVersion: '14.0.0',
  },
};
```

---

### 5. StateStore

Interface for persisting and retrieving workflow state.

#### TypeScript Interface

```typescript
/**
 * Workflow execution state
 */
export enum WorkflowState {
  PENDING = 'pending',
  RUNNING = 'running',
  BLOCKED = 'blocked',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

/**
 * Step execution result
 */
export interface StepExecutionResult {
  /** Step ID */
  stepId: string;
  /** Execution status */
  status: 'completed' | 'failed' | 'skipped';
  /** Start timestamp */
  startedAt: Date;
  /** End timestamp */
  completedAt: Date;
  /** Duration in milliseconds */
  durationMs: number;
  /** Retry attempts */
  retryAttempts: number;
  /** Error (if failed) */
  error?: {
    type: string;
    message: string;
    stack?: string;
  };
  /** Output summary */
  outputSummary?: string;
}

/**
 * Workflow execution metadata
 */
export interface WorkflowExecutionMetadata {
  /** Workflow ID */
  workflowId: string;
  /** Ability ID */
  abilityId: string;
  /** Ability version */
  abilityVersion: string;
  /** Execution mode */
  mode: ExecutionMode;
  /** Current state */
  state: WorkflowState;
  /** Current step pointer */
  currentStepId: string | null;
  /** Completed step IDs */
  completedSteps: Set<string>;
  /** Failed step IDs */
  failedSteps: Set<string>;
  /** Skipped step IDs */
  skippedSteps: Set<string>;
  /** Step execution results */
  stepResults: Map<string, StepExecutionResult>;
  /** Execution metrics */
  metrics: {
    totalDurationMs: number;
    stepCount: number;
    retryCount: number;
    timeoutCount: number;
    rollbackCount: number;
  };
  /** Start timestamp */
  startedAt: Date;
  /** End timestamp */
  completedAt?: Date;
  /** Version for optimistic concurrency control */
  version: number;
  /** Event log checksum */
  eventLogChecksum?: string;
}

/**
 * State transition event
 */
export interface StateTransitionEvent {
  /** Event ID */
  eventId: string;
  /** Workflow ID */
  workflowId: string;
  /** Event type */
  eventType: 'workflow_started' | 'step_started' | 'step_completed' | 'step_failed' | 'workflow_completed' | 'workflow_failed' | 'workflow_cancelled';
  /** Previous state */
  fromState: WorkflowState;
  /** New state */
  toState: WorkflowState;
  /** Step ID (if applicable) */
  stepId?: string;
  /** Transition data */
  data: Record<string, unknown>;
  /** Actor (user/system) */
  actor: string;
  /** Timestamp */
  timestamp: Date;
  /** Idempotency key */
  idempotencyKey: string;
}

/**
 * StateStore interface for workflow persistence
 */
export interface StateStore {
  /**
   * Initialize a new workflow
   */
  initWorkflow(
    workflowId: string,
    abilityId: string,
    abilityVersion: string,
    mode: ExecutionMode,
    idempotencyKey: string
  ): Promise<WorkflowExecutionMetadata>;

  /**
   * Get workflow metadata
   */
  getWorkflow(workflowId: string): Promise<WorkflowExecutionMetadata | null>;

  /**
   * Update workflow state with optimistic locking
   */
  updateWorkflowState(
    workflowId: string,
    updates: Partial<WorkflowExecutionMetadata>,
    expectedVersion: number
  ): Promise<WorkflowExecutionMetadata>;

  /**
   * Record a step execution result
   */
  recordStepResult(
    workflowId: string,
    stepResult: StepExecutionResult,
    idempotencyKey: string
  ): Promise<void>;

  /**
   * Append a state transition event
   */
  appendEvent(event: StateTransitionEvent): Promise<void>;

  /**
   * Get state transition history
   */
  getEventHistory(workflowId: string): Promise<StateTransitionEvent[]>;

  /**
   * Acquire a lock for workflow mutation
   */
  acquireLock(workflowId: string, ttlMs: number): Promise<boolean>;

  /**
   * Release a workflow lock
   */
  releaseLock(workflowId: string): Promise<void>;

  /**
   * List workflows by state
   */
  listWorkflowsByState(state: WorkflowState): Promise<WorkflowExecutionMetadata[]>;

  /**
   * Clean up old completed workflows
   */
  cleanupCompletedWorkflows(olderThanMs: number): Promise<number>;
}
```

#### Zod Schema

```typescript
export const WorkflowStateSchema = z.enum([
  'pending',
  'running',
  'blocked',
  'completed',
  'failed',
  'cancelled',
]);

export const StepExecutionResultSchema = z.object({
  stepId: z.string(),
  status: z.enum(['completed', 'failed', 'skipped']),
  startedAt: z.date(),
  completedAt: z.date(),
  durationMs: z.number().nonnegative(),
  retryAttempts: z.number().int().nonnegative(),
  error: z.object({
    type: z.string(),
    message: z.string(),
    stack: z.string().optional(),
  }).optional(),
  outputSummary: z.string().optional(),
});

export const WorkflowExecutionMetadataSchema = z.object({
  workflowId: z.string().uuid(),
  abilityId: z.string(),
  abilityVersion: z.string(),
  mode: ExecutionModeSchema,
  state: WorkflowStateSchema,
  currentStepId: z.string().nullable(),
  completedSteps: z.set(z.string()),
  failedSteps: z.set(z.string()),
  skippedSteps: z.set(z.string()),
  stepResults: z.map(z.string(), StepExecutionResultSchema),
  metrics: z.object({
    totalDurationMs: z.number().nonnegative(),
    stepCount: z.number().int().nonnegative(),
    retryCount: z.number().int().nonnegative(),
    timeoutCount: z.number().int().nonnegative(),
    rollbackCount: z.number().int().nonnegative(),
  }),
  startedAt: z.date(),
  completedAt: z.date().optional(),
  version: z.number().int().nonnegative(),
  eventLogChecksum: z.string().optional(),
});

export const StateTransitionEventSchema = z.object({
  eventId: z.string().uuid(),
  workflowId: z.string().uuid(),
  eventType: z.enum([
    'workflow_started',
    'step_started',
    'step_completed',
    'step_failed',
    'workflow_completed',
    'workflow_failed',
    'workflow_cancelled',
  ]),
  fromState: WorkflowStateSchema,
  toState: WorkflowStateSchema,
  stepId: z.string().optional(),
  data: z.record(z.unknown()),
  actor: z.string(),
  timestamp: z.date(),
  idempotencyKey: z.string(),
});
```

#### Example Instance

```typescript
const workflowMetadata: WorkflowExecutionMetadata = {
  workflowId: '550e8400-e29b-41d4-a716-446655440000',
  abilityId: 'testing-assistant',
  abilityVersion: '1.0.0',
  mode: ExecutionMode.FLEXIBLE,
  state: WorkflowState.RUNNING,
  currentStepId: 'plan',
  completedSteps: new Set(['analyze']),
  failedSteps: new Set(),
  skippedSteps: new Set(),
  stepResults: new Map([
    [
      'analyze',
      {
        stepId: 'analyze',
        status: 'completed',
        startedAt: new Date('2026-02-13T10:00:00Z'),
        completedAt: new Date('2026-02-13T10:00:15Z'),
        durationMs: 15000,
        retryAttempts: 0,
        outputSummary: 'Successfully read calculator.ts',
      },
    ],
  ]),
  metrics: {
    totalDurationMs: 15000,
    stepCount: 3,
    retryCount: 0,
    timeoutCount: 0,
    rollbackCount: 0,
  },
  startedAt: new Date('2026-02-13T10:00:00Z'),
  version: 2,
  eventLogChecksum: 'sha256:abc123...',
};
```

---

### 6. ActionGateway

Interface for executing actions through platform adapters.

#### TypeScript Interface

```typescript
/**
 * Action execution context
 */
export interface ActionExecutionContext {
  /** Session ID */
  sessionId: string;
  /** Workflow ID */
  workflowId: string;
  /** Step ID */
  stepId: string;
  /** Action to execute */
  action: WorkflowAction;
  /** Context envelope */
  context: ContextEnvelope;
  /** Timeout in milliseconds */
  timeoutMs: number;
  /** Correlation ID for tracing */
  correlationId: string;
}

/**
 * Action execution result
 */
export interface ActionExecutionResult {
  /** Execution ID */
  executionId: string;
  /** Success flag */
  success: boolean;
  /** Result data */
  data?: unknown;
  /** Error (if failed) */
  error?: {
    type: string;
    message: string;
    stack?: string;
    retryable: boolean;
  };
  /** Execution duration in milliseconds */
  durationMs: number;
  /** Validation results */
  validationResults?: {
    passed: boolean;
    failures: ValidationFailure[];
  };
  /** Output metadata */
  metadata: {
    tokenCount?: number;
    byteSize?: number;
    tool?: string;
  };
}

/**
 * Validation failure
 */
export interface ValidationFailure {
  /** Rule that failed */
  rule: ValidationRule;
  /** Actual value */
  actualValue: unknown;
  /** Failure reason */
  reason: string;
}

/**
 * ActionGateway interface for executing actions
 */
export interface ActionGateway {
  /**
   * Execute an action
   */
  executeAction(
    context: ActionExecutionContext
  ): Promise<ActionExecutionResult>;

  /**
   * Validate action output
   */
  validateOutput(
    output: unknown,
    rules: ValidationRule[]
  ): Promise<{ passed: boolean; failures: ValidationFailure[] }>;

  /**
   * Check if action type is supported
   */
  supportsActionType(actionType: string): boolean;

  /**
   * Get available action types
   */
  getAvailableActionTypes(): string[];
}
```

#### Zod Schema

```typescript
export const ActionExecutionContextSchema = z.object({
  sessionId: z.string().uuid(),
  workflowId: z.string().uuid(),
  stepId: z.string(),
  action: WorkflowActionSchema,
  context: ContextEnvelopeSchema,
  timeoutMs: z.number().int().positive(),
  correlationId: z.string(),
});

export const ValidationFailureSchema = z.object({
  rule: ValidationRuleSchema,
  actualValue: z.unknown(),
  reason: z.string(),
});

export const ActionExecutionResultSchema = z.object({
  executionId: z.string().uuid(),
  success: z.boolean(),
  data: z.unknown().optional(),
  error: z.object({
    type: z.string(),
    message: z.string(),
    stack: z.string().optional(),
    retryable: z.boolean(),
  }).optional(),
  durationMs: z.number().nonnegative(),
  validationResults: z.object({
    passed: z.boolean(),
    failures: z.array(ValidationFailureSchema),
  }).optional(),
  metadata: z.object({
    tokenCount: z.number().int().nonnegative().optional(),
    byteSize: z.number().int().nonnegative().optional(),
    tool: z.string().optional(),
  }),
});
```

#### Example Instance

```typescript
const actionResult: ActionExecutionResult = {
  executionId: '990e8400-e29b-41d4-a716-446655440000',
  success: true,
  data: {
    filePath: './src/calculator.ts',
    content: 'export class Calculator { ... }',
  },
  durationMs: 120,
  validationResults: {
    passed: true,
    failures: [],
  },
  metadata: {
    tokenCount: 500,
    byteSize: 2048,
    tool: 'mcp_read',
  },
};
```

---

### 7. PolicyDecision

Standalone policy decision result (duplicate of ExecutionPolicy for backward compatibility).

See **ExecutionPolicy** above for the complete specification.

---

## Validation Criteria

### Schema Validation
- All Zod schemas must successfully parse valid example instances
- Invalid inputs must be rejected with descriptive error messages
- Optional fields must be correctly handled

### Type Safety
- All interfaces must be exported from `packages/ability-core/src/schema/index.ts`
- No `any` types allowed in production interfaces
- All enums must use string literals for serialization safety

### Example Completeness
- Each interface must have at least one complete example instance
- Examples must demonstrate realistic usage scenarios
- Examples must pass their corresponding Zod schema validation

### Runtime Validation
- All external inputs must be validated with Zod schemas before processing
- Validation errors must include helpful error messages
- Validation must be performed at system boundaries (MCP server, plugin entry points)

### Testing Requirements
- Unit tests must verify schema validation for all interfaces
- Tests must cover valid inputs, invalid inputs, and edge cases
- Tests must verify example instances pass validation

---

## Implementation Notes

1. **Version Compatibility**: All ability definitions must specify a semantic version. The core system must validate version compatibility before execution.

2. **Token Budgets**: Context loading must respect token limits and fail fast if budgets are exceeded during resolution.

3. **Rollback Safety**: Rollback handlers must be idempotent and safe to retry. Rollback failures must not hide the original failure cause.

4. **Concurrency**: StateStore implementations must use optimistic locking (version field) to prevent lost updates in concurrent scenarios.

5. **Observability**: All interfaces should include correlation IDs, timestamps, and duration metrics for distributed tracing.

6. **Secret Protection**: Context resolution must apply redaction patterns before building the ContextEnvelope.

7. **Performance**: Trigger matching must complete in < 10ms for collections of up to 1000 abilities (see PLAN/13-trigger-matching-specification.md).
