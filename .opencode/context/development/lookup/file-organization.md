# Lookup: File Organization Rules

**Purpose**: Quick reference for organizing TypeScript project files by function and responsibility.

---

## Standard Directory Structure

```
src/
├── core/               # Core business logic
│   ├── pattern-matcher.ts
│   ├── ability-loader.ts
│   └── context-formatter.ts
├── config/             # Configuration management
│   ├── config-loader.ts
│   ├── config-schema.ts
│   └── ability-schema.ts
├── utils/              # Shared utilities
│   ├── logger.ts
│   ├── error-handler.ts
│   └── path-utils.ts
├── types/              # Shared type definitions
│   └── index.ts
├── orchestrator.ts     # Main orchestration logic
└── index.ts            # Entry point

cli-src/
├── commands/           # CLI commands
│   ├── init.ts
│   ├── validate.ts
│   └── test.ts
├── utils/              # CLI utilities
│   ├── prompts.ts
│   ├── logger.ts
│   └── fs.ts
└── index.ts            # CLI entry point

tests/
├── unit/               # Unit tests
│   ├── pattern-matcher.test.ts
│   └── ability-loader.test.ts
├── integration/        # Integration tests
│   └── plugin.test.ts
└── fixtures/           # Test data
    └── abilities/
```

---

## Folder Purposes

| Folder | Purpose | File Types | Max Lines |
|--------|---------|------------|-----------|
| `core/` | Business logic, domain models | Classes, pure functions | 200 |
| `config/` | Configuration loading, schemas | Loaders, Zod schemas | 150 |
| `utils/` | Shared utilities, helpers | Pure functions, classes | 100 |
| `types/` | Type definitions, interfaces | TypeScript types/interfaces | 200 |
| `commands/` | CLI command implementations | Command handlers | 200 |
| `tests/` | Test files | Vitest tests | 300 |

---

## File Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Classes | kebab-case | `pattern-matcher.ts` |
| Utilities | kebab-case | `error-handler.ts` |
| Types | kebab-case | `ability-types.ts` |
| Tests | `*.test.ts` | `pattern-matcher.test.ts` |
| Config | kebab-case | `config-schema.ts` |
| Entry points | `index.ts` | `src/index.ts` |

---

## File Size Guidelines

| File Type | Target Lines | Max Lines | Action if Exceeded |
|-----------|--------------|-----------|-------------------|
| Core logic | 100-150 | 200 | Extract to multiple files |
| Utilities | 50-80 | 100 | Split by responsibility |
| Config | 50-100 | 150 | Separate schemas |
| Types | 50-150 | 200 | Group by domain |
| Tests | 100-200 | 300 | Split by test suite |
| Entry point | 50-100 | 150 | Extract orchestrator |

---

## When to Extract Files

### Extract When:
- File exceeds 200 lines
- Multiple responsibilities (violates SRP)
- Hard to test (tight coupling)
- Reused in multiple places
- Complex logic that needs isolation

### Example: Extract Orchestrator

**Before** (353 lines in `index.ts`):
```typescript
// src/index.ts
const AbilityControl: Plugin = async (ctx) => {
  // 353 lines of logic mixed with plugin hooks
  // - Ability loading
  // - Pattern detection
  // - Context injection
  // - Event handling
  // - Logging
}
```

**After** (50 lines in `index.ts`, 200 lines in `orchestrator.ts`):
```typescript
// src/index.ts (50 lines)
import { AbilityOrchestrator } from "./orchestrator"

const AbilityControl: Plugin = async (ctx) => {
  const orchestrator = new AbilityOrchestrator(ctx)
  await orchestrator.initialize()
  
  return {
    "chat.message": (input, output) => orchestrator.handleChatMessage(input, output),
    "event": ({ event }) => orchestrator.handleEvent(event)
  }
}

// src/orchestrator.ts (200 lines)
export class AbilityOrchestrator {
  // All business logic here
}
```

---

## Dependency Flow

```
index.ts (entry point)
  ↓
orchestrator.ts (coordination)
  ↓
core/ (business logic)
  ↓
config/ (configuration)
  ↓
utils/ (shared utilities)
  ↓
types/ (type definitions)
```

**Rule**: Higher layers depend on lower layers, never reverse.

---

## Import Organization

```typescript
// 1. External dependencies
import { Plugin } from "@opencode-ai/plugin"
import { z } from "zod"

// 2. Internal core
import { PatternMatcher } from "./core/pattern-matcher"
import { AbilityLoader } from "./core/ability-loader"

// 3. Internal config
import { ConfigLoader } from "./config/config-loader"
import { ConfigSchema } from "./config/config-schema"

// 4. Internal utils
import { AbilityControlLogger } from "./utils/logger"
import { ErrorHandler } from "./utils/error-handler"

// 5. Types
import type { Ability, Config, DetectionResult } from "./types"
```

---

## File Responsibility Matrix

| File | Single Responsibility | Dependencies |
|------|----------------------|--------------|
| `pattern-matcher.ts` | Detect triggers from patterns | `types/` |
| `ability-loader.ts` | Load abilities from YAML | `config/`, `types/` |
| `config-loader.ts` | Load configuration | `config/`, `utils/` |
| `context-formatter.ts` | Format context for injection | `types/` |
| `logger.ts` | Structured logging | None |
| `orchestrator.ts` | Coordinate all components | `core/`, `config/`, `utils/` |
| `index.ts` | Plugin entry point | `orchestrator.ts` |

---

## Anti-Patterns to Avoid

| Anti-Pattern | Problem | Solution |
|--------------|---------|----------|
| **God object** | 353-line file with all logic | Extract orchestrator |
| **Circular deps** | A imports B, B imports A | Introduce interface/abstraction |
| **Deep nesting** | `src/a/b/c/d/e/file.ts` | Max 3 levels deep |
| **Mixed concerns** | Config + logic in same file | Separate by responsibility |
| **No tests** | Logic without test coverage | Co-locate tests |

---

## Refactoring Checklist

When organizing files:

- [ ] Each file has single responsibility?
- [ ] Files under 200 lines?
- [ ] Clear dependency flow (no circular)?
- [ ] Imports organized by category?
- [ ] Tests co-located with implementation?
- [ ] Folder structure matches domain?
- [ ] Entry point is minimal (<150 lines)?

---

**Related**:
- `concepts/code-quality-standards.md` - Overall standards
- `errors/architecture-antipatterns.md` - What to avoid
- `guides/refactoring-workflow.md` - How to refactor
