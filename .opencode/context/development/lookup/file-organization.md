# Lookup: File Organization Rules

**Purpose**: Quick reference for organizing TypeScript project files by function and responsibility.

---

## Standard Directory Structure

```
packages/plugin/src/
├── core/               # Core business logic (pure FP)
│   ├── abilities/
│   ├── detection/
│   ├── injection/
│   ├── execution/
│   ├── safety/
│   ├── workflow/
│   └── utils/
├── adapters/           # Platform adapters (IO)
│   ├── opencode/
│   └── filesystem/
├── hooks/              # Event handlers
└── index.ts            # Entry point

packages/plugin/abilities/
└── [built-in abilities]

packages/cli/src/
├── commands/           # CLI commands
│   ├── init.ts
│   ├── validate.ts
│   └── test.ts
├── utils/              # CLI utilities
│   ├── prompts.ts
│   ├── logger.ts
│   └── fs.ts
└── index.ts            # CLI entry point

packages/shared/src/
├── types/              # Shared type definitions
└── schemas/            # Shared schemas

testing-framework/
├── core/               # Pure, stateless functions
│   ├── types/
│   ├── config.ts
│   └── utils/
├── modules/            # Feature modules
│   ├── sdk/
│   ├── logging/
│   ├── testing/
│   ├── assertions/
│   └── reporting/
└── cli/                # CLI interface

examples/
└── [example abilities]
```

---

## Folder Purposes

| Folder | Purpose | File Types | Max Lines |
|--------|---------|------------|-----------|
| `core/` | Pure business logic (FP) | Pure functions, types | 200 |
| `adapters/` | Platform integration (IO) | Adapters, wrappers | 150 |
| `hooks/` | Event handlers | Hook implementations | 100 |
| `shared/types/` | Shared type definitions | TypeScript types/interfaces | 200 |
| `shared/schemas/` | Shared schemas | Zod schemas | 150 |
| `cli/commands/` | CLI command implementations | Command handlers | 200 |
| `testing-framework/` | Testing framework | Tests, modules | 300 |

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

### Example: Functional Core, Imperative Shell

**Before** (353 lines in `index.ts`):
```typescript
// packages/plugin/src/index.ts
const AbilityControl: Plugin = async (ctx) => {
  // 353 lines of logic mixed with plugin hooks
  // - Ability loading
  // - Pattern detection
  // - Context injection
  // - Event handling
  // - Logging
}
```

**After** (Functional core + Imperative shell):
```typescript
// packages/plugin/src/index.ts (50 lines - imperative shell)
import { createWorkflow } from "./core/workflow"
import { createOpenCodeAdapter } from "./adapters/opencode"

const AbilityControl: Plugin = async (ctx) => {
  const adapter = createOpenCodeAdapter(ctx)
  const workflow = createWorkflow(adapter)
  
  return {
    "chat.message": (input, output) => workflow.handleMessage(input, output),
    "event": ({ event }) => workflow.handleEvent(event)
  }
}

// packages/plugin/src/core/workflow/index.ts (200 lines - pure logic)
export function createWorkflow(adapter: Adapter) {
  // All business logic here (pure functions)
}
```

---

## Dependency Flow

```
packages/plugin/src/index.ts (entry point - imperative shell)
  ↓
packages/plugin/src/adapters/ (platform integration - IO)
  ↓
packages/plugin/src/core/ (business logic - pure FP)
  ↓
packages/shared/src/ (shared types and schemas)
```

**Rule**: Core is pure and has no dependencies. Adapters depend on core. Entry point depends on both.

---

## Import Organization

```typescript
// 1. External dependencies
import { Plugin } from "@opencode-ai/plugin"
import { z } from "zod"

// 2. Shared types and schemas
import type { Ability, Config, DetectionResult } from "@ability-control/shared"
import { AbilitySchema } from "@ability-control/shared"

// 3. Core logic (pure functions)
import { detectAbility } from "./core/detection"
import { injectContext } from "./core/injection"

// 4. Adapters (IO)
import { createOpenCodeAdapter } from "./adapters/opencode"
import { createFilesystemAdapter } from "./adapters/filesystem"

// 5. Hooks
import { createChatMessageHook } from "./hooks/chat-message"
```

---

## File Responsibility Matrix

| File | Single Responsibility | Dependencies |
|------|----------------------|--------------|
| `core/detection/index.ts` | Detect triggers from patterns | `@ability-control/shared` |
| `core/abilities/loader.ts` | Load abilities from YAML | `@ability-control/shared` |
| `core/injection/index.ts` | Format context for injection | `@ability-control/shared` |
| `core/safety/index.ts` | Safety validation | `@ability-control/shared` |
| `adapters/opencode/index.ts` | OpenCode platform integration | `core/` |
| `adapters/filesystem/index.ts` | Filesystem operations | `core/` |
| `hooks/chat-message.ts` | Chat message event handler | `core/`, `adapters/` |
| `index.ts` | Plugin entry point | `core/`, `adapters/`, `hooks/` |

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
