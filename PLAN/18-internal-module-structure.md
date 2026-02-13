# Internal Module Structure

## Purpose

This document specifies the internal directory structure, module organization, responsibility matrix, import rules, and file naming conventions for all packages in the ability-control monorepo.

## Related documents

- [02-architecture-and-packages.md](./02-architecture-and-packages.md) - Package boundaries
- [05-phased-implementation.md](./05-phased-implementation.md) - Implementation phases

---

## Monorepo Structure

```
ability-control/
├── packages/
│   ├── ability-core/
│   ├── ability-state/
│   ├── ability-mcp-server/
│   ├── opencode-plugin/
│   ├── claude-plugin/
│   └── test-harness/
├── PLAN/
├── docs/
├── examples/
├── package.json
├── tsconfig.json
└── turbo.json
```

---

## Package: ability-core

**Purpose:** Core orchestration logic, schema definitions, trigger matching, policy engine, context resolution.

### Directory Structure

```
packages/ability-core/
├── src/
│   ├── index.ts                    # Public API exports
│   ├── schema/                     # Schema definitions and validation
│   │   ├── index.ts
│   │   ├── ability-definition.ts   # AbilityDefinition schema
│   │   ├── workflow-plan.ts        # WorkflowPlan schema
│   │   ├── execution-policy.ts     # ExecutionPolicy schema
│   │   ├── context-envelope.ts     # ContextEnvelope schema
│   │   ├── action-gateway.ts       # ActionGateway interface
│   │   └── validators.ts           # Zod validators
│   ├── matching/                   # Trigger matching and confidence scoring
│   │   ├── index.ts
│   │   ├── pattern-evaluator.ts    # Pattern evaluation logic
│   │   ├── confidence-scorer.ts    # Confidence calculation
│   │   ├── tie-breaker.ts          # Tie-breaking rules
│   │   └── explicit-invocation.ts  # @ability-id parsing
│   ├── policy/                     # Policy engine
│   │   ├── index.ts
│   │   ├── policy-evaluator.ts     # Policy evaluation
│   │   ├── policy-rules.ts         # Rule definitions
│   │   ├── violation-detector.ts   # Violation detection
│   │   └── decision-maker.ts       # Policy decision logic
│   ├── executor/                   # Workflow execution
│   │   ├── index.ts
│   │   ├── workflow-executor.ts    # Main executor
│   │   ├── step-runner.ts          # Step execution
│   │   ├── retry-handler.ts        # Retry logic
│   │   ├── rollback-handler.ts     # Rollback execution
│   │   └── timeout-manager.ts      # Timeout handling
│   ├── context/                    # Context resolution
│   │   ├── index.ts
│   │   ├── context-resolver.ts     # Main resolver
│   │   ├── file-loader.ts          # File loading
│   │   ├── condition-evaluator.ts  # Conditional context
│   │   ├── provenance-tracker.ts   # Provenance tracking
│   │   └── token-counter.ts        # Token counting
│   ├── planner/                    # Workflow planning
│   │   ├── index.ts
│   │   ├── workflow-planner.ts     # Plan generation
│   │   ├── dependency-analyzer.ts  # Dependency graph
│   │   └── step-resolver.ts        # Step resolution
│   ├── utils/                      # Shared utilities
│   │   ├── index.ts
│   │   ├── logger.ts               # Structured logging
│   │   ├── metrics.ts              # Metrics collection
│   │   ├── tracer.ts               # Distributed tracing
│   │   ├── correlation-id.ts       # Correlation ID generation
│   │   └── error-mapper.ts         # Error type mapping
│   └── types/                      # TypeScript type definitions
│       ├── index.ts
│       ├── common.ts               # Common types
│       ├── events.ts               # Event types
│       └── errors.ts               # Error types
├── test/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── package.json
├── tsconfig.json
└── README.md
```

### Module Responsibilities

| Module | Responsibility |
|--------|----------------|
| `schema/` | Schema definitions, Zod validators, type exports |
| `matching/` | Trigger pattern evaluation, confidence scoring, tie-breaking |
| `policy/` | Policy evaluation, violation detection, decision making |
| `executor/` | Workflow and step execution, retry/timeout/rollback handling |
| `context/` | Context resolution, file loading, conditional evaluation |
| `planner/` | Workflow plan generation, dependency analysis |
| `utils/` | Logging, metrics, tracing, correlation IDs |
| `types/` | Shared TypeScript type definitions |

### Public API (`src/index.ts`)

```typescript
// Schema exports
export * from './schema';

// Core functions
export { detectAbilities } from './matching';
export { evaluatePolicy } from './policy';
export { resolveContext } from './context';
export { createWorkflowPlan } from './planner';
export { executeWorkflow } from './executor';

// Utilities
export { Logger, Metrics, Tracer } from './utils';

// Types
export * from './types';
```

---

## Package: ability-state

**Purpose:** State persistence, state store implementations, locking, caching.

### Directory Structure

```
packages/ability-state/
├── src/
│   ├── index.ts                    # Public API exports
│   ├── store/                      # StateStore interface and base
│   │   ├── index.ts
│   │   ├── state-store.ts          # StateStore interface
│   │   ├── base-store.ts           # Base implementation helpers
│   │   └── event-store.ts          # Event sourcing helpers
│   ├── adapters/                   # Store implementations
│   │   ├── index.ts
│   │   ├── memory-store.ts         # In-memory store
│   │   ├── file-store.ts           # File-based store
│   │   └── sqlite-store.ts         # SQLite store
│   ├── lock/                       # Locking mechanisms
│   │   ├── index.ts
│   │   ├── lock-manager.ts         # Lock management
│   │   ├── memory-lock.ts          # In-memory locks
│   │   └── file-lock.ts            # File-based locks
│   ├── cache/                      # Caching layer
│   │   ├── index.ts
│   │   ├── lru-cache.ts            # LRU cache implementation
│   │   └── cache-policy.ts         # Cache TTL/eviction policies
│   └── utils/                      # State utilities
│       ├── index.ts
│       ├── checksum.ts             # Checksum calculation
│       ├── serialization.ts        # JSON serialization
│       └── migration.ts            # Schema migration helpers
├── test/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── package.json
├── tsconfig.json
└── README.md
```

### Module Responsibilities

| Module | Responsibility |
|--------|----------------|
| `store/` | StateStore interface definition |
| `adapters/` | Concrete store implementations (memory, file, SQLite) |
| `lock/` | Distributed locking for concurrent access |
| `cache/` | Caching layer for read-heavy operations |
| `utils/` | Checksum, serialization, migration utilities |

### Public API (`src/index.ts`)

```typescript
// StateStore interface
export { StateStore } from './store';

// Store implementations
export { MemoryStore } from './adapters/memory-store';
export { FileStore } from './adapters/file-store';
export { SQLiteStore } from './adapters/sqlite-store';

// Lock manager
export { LockManager } from './lock';

// Cache
export { LRUCache, CachePolicy } from './cache';
```

---

## Package: ability-mcp-server

**Purpose:** MCP server implementation exposing core and state operations.

### Directory Structure

```
packages/ability-mcp-server/
├── src/
│   ├── index.ts                    # Server entry point
│   ├── server/                     # MCP server setup
│   │   ├── index.ts
│   │   ├── mcp-server.ts           # Main server class
│   │   ├── transport.ts            # Stdio transport
│   │   └── lifecycle.ts            # Startup/shutdown
│   ├── tools/                      # MCP tool handlers
│   │   ├── index.ts
│   │   ├── ability-detect.ts       # ability_detect tool
│   │   ├── ability-context.ts      # ability_get_context tool
│   │   ├── workflow-init.ts        # workflow_init tool
│   │   ├── workflow-state.ts       # workflow_get_state tool
│   │   ├── workflow-next-step.ts   # workflow_get_next_step tool
│   │   ├── workflow-authorize.ts   # workflow_authorize_action tool
│   │   ├── workflow-record.ts      # workflow_record_step tool
│   │   ├── workflow-complete.ts    # workflow_complete tool
│   │   ├── workflow-fail.ts        # workflow_fail tool
│   │   └── workflow-cancel.ts      # workflow_cancel tool
│   ├── schemas/                    # MCP tool input/output schemas
│   │   ├── index.ts
│   │   ├── ability-detect-schema.ts
│   │   ├── workflow-init-schema.ts
│   │   └── ...                     # Other tool schemas
│   ├── handlers/                   # Request handlers
│   │   ├── index.ts
│   │   ├── initialize-handler.ts   # Protocol handshake
│   │   ├── tools-list-handler.ts   # Tool catalog
│   │   └── tool-call-handler.ts    # Tool invocation
│   ├── middleware/                 # Server middleware
│   │   ├── index.ts
│   │   ├── validation.ts           # Schema validation
│   │   ├── error-handler.ts        # Error mapping
│   │   ├── logging.ts              # Request/response logging
│   │   └── idempotency.ts          # Idempotency checking
│   └── utils/                      # Server utilities
│       ├── index.ts
│       ├── response-builder.ts     # MCP response formatting
│       └── error-codes.ts          # MCP error code registry
├── test/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── package.json
├── tsconfig.json
└── README.md
```

### Module Responsibilities

| Module | Responsibility |
|--------|----------------|
| `server/` | MCP server lifecycle, transport, configuration |
| `tools/` | Individual MCP tool implementations |
| `schemas/` | JSON schemas for tool inputs/outputs |
| `handlers/` | Protocol-level request handlers |
| `middleware/` | Validation, error handling, logging |
| `utils/` | Response formatting, error codes |

### Entry Point (`src/index.ts`)

```typescript
import { MCPServer } from './server';
import { StateStore } from '@ability-control/ability-state';
import { Logger } from '@ability-control/ability-core';

export async function startMCPServer(options: {
  stateStore: StateStore;
  logger: Logger;
  port?: number;
}): Promise<void> {
  const server = new MCPServer(options);
  await server.start();
}
```

---

## Package: opencode-plugin

**Purpose:** OpenCode plugin adapter with in-process core integration.

### Directory Structure

```
packages/opencode-plugin/
├── src/
│   ├── index.ts                    # Plugin entry point
│   ├── plugin/                     # Plugin setup
│   │   ├── index.ts
│   │   ├── plugin.ts               # Main plugin class
│   │   ├── hooks.ts                # OpenCode hook registration
│   │   └── lifecycle.ts            # Plugin lifecycle
│   ├── adapters/                   # Event/tool adapters
│   │   ├── index.ts
│   │   ├── event-adapter.ts        # OpenCode event → core event
│   │   ├── tool-adapter.ts         # Core action → OpenCode tool
│   │   └── response-adapter.ts     # OpenCode result → core result
│   ├── handlers/                   # Event handlers
│   │   ├── index.ts
│   │   ├── message-handler.ts      # onMessage handler
│   │   ├── file-handler.ts         # onFileOpen/Change handlers
│   │   └── project-handler.ts      # onProjectOpen handler
│   ├── executors/                  # Action executors
│   │   ├── index.ts
│   │   ├── read-executor.ts        # Execute read action
│   │   ├── write-executor.ts       # Execute write action
│   │   ├── bash-executor.ts        # Execute bash action
│   │   └── ...                     # Other executors
│   ├── context/                    # Context management
│   │   ├── index.ts
│   │   ├── context-injector.ts     # Inject context to OpenCode
│   │   └── session-tracker.ts      # Track session state
│   └── utils/                      # Plugin utilities
│       ├── index.ts
│       ├── path-resolver.ts        # Path resolution
│       └── capability-detector.ts  # Detect OpenCode capabilities
├── test/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── package.json
├── tsconfig.json
└── README.md
```

### Module Responsibilities

| Module | Responsibility |
|--------|----------------|
| `plugin/` | Plugin initialization, hook registration |
| `adapters/` | Translation between OpenCode and core |
| `handlers/` | OpenCode event handlers |
| `executors/` | Action execution via OpenCode tools |
| `context/` | Context injection and session tracking |
| `utils/` | Path resolution, capability detection |

### Entry Point (`src/index.ts`)

```typescript
import { OpenCodePlugin } from './plugin';

export default {
  activate(context: OpenCodeContext) {
    const plugin = new OpenCodePlugin(context);
    return plugin.activate();
  },
  
  deactivate() {
    // Cleanup
  },
};
```

---

## Package: claude-plugin

**Purpose:** Claude Code plugin with MCP integration.

### Directory Structure

```
packages/claude-plugin/
├── .claude-plugin                  # Plugin manifest
├── skills/                         # Skill definitions
│   └── ability-control.md          # Main skill
├── agents/                         # Agent implementations
│   └── workflow-agent/
│       ├── agent.ts                # Agent entry point
│       ├── detection.ts            # Ability detection flow
│       ├── execution.ts            # Workflow execution flow
│       └── error-handling.ts       # Error handling
├── hooks/                          # Plugin hooks
│   └── pre-message.ts              # Pre-message hook
├── mcp/                            # MCP client integration
│   ├── client.ts                   # MCP client wrapper
│   ├── tool-caller.ts              # Tool call helpers
│   └── response-parser.ts          # Parse MCP responses
├── utils/                          # Plugin utilities
│   ├── context-formatter.ts        # Format context for Claude
│   └── correlation-id.ts           # Correlation ID tracking
├── test/
│   └── integration/
├── package.json
├── tsconfig.json
└── README.md
```

### Module Responsibilities

| Module | Responsibility |
|--------|----------------|
| `skills/` | Skill markdown files |
| `agents/` | Agent logic for workflow execution |
| `hooks/` | Pre-message and other hooks |
| `mcp/` | MCP client integration |
| `utils/` | Context formatting, correlation IDs |

### Plugin Manifest (`.claude-plugin`)

```json
{
  "name": "ability-control",
  "version": "1.0.0",
  "description": "Intent-driven workflow orchestration for Claude Code",
  "agents": [
    {
      "name": "workflow-agent",
      "entry": "agents/workflow-agent/agent.ts",
      "description": "Executes workflows with strict ordering"
    }
  ],
  "hooks": [
    {
      "name": "pre-message",
      "entry": "hooks/pre-message.ts"
    }
  ],
  "mcp": {
    "server": "@ability-control/mcp-server",
    "transport": "stdio"
  }
}
```

---

## Package: test-harness

**Purpose:** Shared test fixtures, parity tests, conformance checks.

### Directory Structure

```
packages/test-harness/
├── src/
│   ├── fixtures/                   # Shared test fixtures
│   │   ├── abilities/
│   │   │   ├── testing-assistant.json
│   │   │   ├── code-reviewer.json
│   │   │   └── ...
│   │   ├── workflows/
│   │   └── contexts/
│   ├── parity/                     # Cross-platform parity tests
│   │   ├── index.ts
│   │   ├── parity-runner.ts        # Run same test on both platforms
│   │   └── assertions.ts           # Parity assertions
│   ├── conformance/                # Conformance tests
│   │   ├── index.ts
│   │   ├── schema-conformance.ts   # Schema validation tests
│   │   ├── mcp-conformance.ts      # MCP protocol tests
│   │   └── state-conformance.ts    # State machine tests
│   ├── stress/                     # Stress and performance tests
│   │   ├── index.ts
│   │   ├── memory-leak-test.ts     # Memory leak detection
│   │   ├── concurrent-test.ts      # Concurrency tests
│   │   └── performance-test.ts     # Performance benchmarks
│   └── utils/                      # Test utilities
│       ├── index.ts
│       ├── mock-state-store.ts     # Mock state store
│       ├── mock-action-gateway.ts  # Mock action gateway
│       └── test-logger.ts          # Test logger
├── test/
├── package.json
├── tsconfig.json
└── README.md
```

### Module Responsibilities

| Module | Responsibility |
|--------|----------------|
| `fixtures/` | Shared test data (abilities, workflows, contexts) |
| `parity/` | Cross-platform behavior verification |
| `conformance/` | Schema and protocol conformance tests |
| `stress/` | Performance, memory, concurrency tests |
| `utils/` | Mock implementations, test utilities |

---

## Module Responsibility Matrix

| Responsibility | Package | Module |
|----------------|---------|--------|
| Schema definition | `ability-core` | `schema/` |
| Trigger matching | `ability-core` | `matching/` |
| Policy evaluation | `ability-core` | `policy/` |
| Workflow execution | `ability-core` | `executor/` |
| Context resolution | `ability-core` | `context/` |
| State persistence | `ability-state` | `store/`, `adapters/` |
| Distributed locking | `ability-state` | `lock/` |
| Caching | `ability-state` | `cache/` |
| MCP server | `ability-mcp-server` | `server/`, `tools/` |
| OpenCode integration | `opencode-plugin` | `adapters/`, `handlers/` |
| Claude integration | `claude-plugin` | `agents/`, `mcp/` |
| Testing | `test-harness` | All modules |

---

## Internal Import Rules

### Allowed Imports

1. **Within same package:** Any module can import from any other module in the same package
2. **Core types:** All packages can import types from `ability-core/src/types`
3. **State interface:** Packages can import `StateStore` interface from `ability-state`
4. **Utilities:** Packages can import utilities from `ability-core/src/utils`

### Forbidden Imports

1. **No circular dependencies:** Packages must not import from packages that depend on them
2. **No adapter imports in core:** `ability-core` must not import from `opencode-plugin` or `claude-plugin`
3. **No implementation leakage:** Packages should import from `index.ts` exports, not internal modules
4. **No test imports in production:** Production code must not import from `test/` directories

### Import Hierarchy

```
ability-core (no dependencies)
    ↑
ability-state (depends on: ability-core types)
    ↑
ability-mcp-server (depends on: ability-core, ability-state)
    ↑
claude-plugin (depends on: mcp-server contract)

ability-core (no dependencies)
    ↑
ability-state (depends on: ability-core types)
    ↑
opencode-plugin (depends on: ability-core, ability-state)

test-harness (depends on: all packages)
```

### Example Valid Imports

```typescript
// ability-state/src/adapters/memory-store.ts
import { StateStore, WorkflowExecutionMetadata } from '../store'; // ✅ Same package
import { ExecutionMode } from '@ability-control/ability-core'; // ✅ Core types

// ability-mcp-server/src/tools/workflow-init.ts
import { createWorkflowPlan } from '@ability-control/ability-core'; // ✅ Core functions
import { StateStore } from '@ability-control/ability-state'; // ✅ State interface

// opencode-plugin/src/adapters/event-adapter.ts
import { detectAbilities } from '@ability-control/ability-core'; // ✅ Core functions
import { MemoryStore } from '@ability-control/ability-state'; // ✅ State implementation
```

### Example Invalid Imports

```typescript
// ability-core/src/matching/pattern-evaluator.ts
import { OpenCodePlugin } from '@ability-control/opencode-plugin'; // ❌ Core cannot import adapters

// ability-state/src/store/state-store.ts
import { MCPServer } from '@ability-control/mcp-server'; // ❌ State cannot import MCP server

// opencode-plugin/src/plugin/plugin.ts
import { MemoryStore } from '@ability-control/ability-state/src/adapters/memory-store'; // ❌ Should use public export
```

---

## File Naming Conventions

### General Rules

1. **Kebab-case for files:** `workflow-executor.ts`, `policy-evaluator.ts`
2. **PascalCase for classes:** Class `WorkflowExecutor` in file `workflow-executor.ts`
3. **camelCase for functions:** Function `evaluatePolicy` in file `policy-evaluator.ts`
4. **Index files:** Use `index.ts` for module public exports
5. **Test files:** Use `.test.ts` or `.spec.ts` suffix

### Patterns

| File Type | Pattern | Example |
|-----------|---------|---------|
| Interface/Type | `<name>.ts` | `state-store.ts` (exports `StateStore` interface) |
| Class | `<name>.ts` | `workflow-executor.ts` (exports `WorkflowExecutor` class) |
| Functions | `<verb-noun>.ts` | `evaluate-policy.ts` (exports `evaluatePolicy` function) |
| Schema | `<name>-schema.ts` | `ability-definition-schema.ts` |
| Constants | `<name>-constants.ts` | `error-codes-constants.ts` |
| Utilities | `<name>.ts` | `logger.ts`, `metrics.ts` |
| Tests | `<name>.test.ts` | `workflow-executor.test.ts` |

### Examples

```
src/
├── schema/
│   ├── index.ts                    # Re-exports all schemas
│   ├── ability-definition.ts       # AbilityDefinition interface + schema
│   └── workflow-plan.ts            # WorkflowPlan interface + schema
├── matching/
│   ├── index.ts
│   ├── pattern-evaluator.ts        # evaluatePattern function
│   ├── confidence-scorer.ts        # calculateConfidence function
│   └── tie-breaker.ts              # breakTie function
├── executor/
│   ├── index.ts
│   ├── workflow-executor.ts        # WorkflowExecutor class
│   ├── step-runner.ts              # StepRunner class
│   └── retry-handler.ts            # RetryHandler class
```

---

## Package.json Configuration

Each package should have consistent `package.json` structure.

### Example (`packages/ability-core/package.json`)

```json
{
  "name": "@ability-control/ability-core",
  "version": "1.0.0",
  "description": "Core orchestration logic for ability-control",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint src/",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "zod": "^3.22.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "typescript": "^5.3.0",
    "vitest": "^1.0.0"
  },
  "exports": {
    ".": "./dist/index.js",
    "./schema": "./dist/schema/index.js",
    "./matching": "./dist/matching/index.js",
    "./policy": "./dist/policy/index.js",
    "./executor": "./dist/executor/index.js",
    "./context": "./dist/context/index.js",
    "./utils": "./dist/utils/index.js",
    "./types": "./dist/types/index.js"
  }
}
```

---

## TypeScript Configuration

### Root `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "node",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "resolveJsonModule": true,
    "composite": true
  },
  "exclude": ["node_modules", "dist", "test"]
}
```

### Package-specific `tsconfig.json` (extends root)

```json
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"],
  "references": [
    { "path": "../ability-core" }
  ]
}
```

---

## Validation Criteria

### Structure Completeness
- [ ] All packages have defined directory structures
- [ ] All modules have clear responsibilities
- [ ] Import rules are documented

### Naming Consistency
- [ ] File naming follows conventions
- [ ] Class/function/variable naming is consistent
- [ ] Public exports use `index.ts`

### Dependency Correctness
- [ ] No circular dependencies
- [ ] Import hierarchy is enforced
- [ ] Package boundaries are respected

### Build Verification
- [ ] All packages build successfully
- [ ] Type checking passes
- [ ] No unused exports
