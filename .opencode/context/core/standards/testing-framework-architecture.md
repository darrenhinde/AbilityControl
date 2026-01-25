<!-- Context: standards/architecture | Priority: critical | Version: 1.0 | Updated: 2026-01-25 -->

# Testing Framework Architecture

## Quick Reference

**Core Philosophy**: Feature modules + Stable core + Stateless functions

**Organization Model**: Horizontal features (not vertical layers)

**Key Principles**:
- ✅ Core = Pure, stateless functions (rarely changes)
- ✅ Modules = Pluggable features (easy to extend)
- ✅ Functions take dependencies (no hidden state)
- ✅ Strategy pattern (no switch statements)

**Decision Tree**: Pure function? → `core/`. Feature logic? → `modules/{feature}/`. User-facing? → `cli/`

---

## Core Philosophy

**Horizontal Feature Modules**: Code organized by feature/capability, not technical layer
**Stable Core**: Pure functions and types that rarely change
**Stateless Functions**: All functions take dependencies explicitly, no hidden state
**Pluggable**: Easy to add new features without modifying existing code

---

## Architecture Structure

```
testing-framework/
│
├── core/                             # ⭐ STABLE CORE (rarely changes)
│   │                                 # Pure, stateless functions only
│   ├── types/                        # Type definitions
│   │   ├── sdk.types.ts              # SDK interfaces (no 'any')
│   │   ├── log.types.ts              # Log parsing types
│   │   ├── test.types.ts             # Test definitions
│   │   └── common.types.ts           # Shared types
│   │
│   ├── config.ts                     # All constants (ports, timeouts, etc)
│   │
│   └── utils/                        # Pure utility functions
│       ├── validators.ts             # validateSessionId(id) → Result
│       ├── parsers.ts                # parseLogLine(line) → LogEntry
│       └── formatters.ts             # formatDuration(ms) → string
│
├── modules/                          # ⭐ FEATURE MODULES (pluggable)
│   │
│   ├── sdk/                          # SDK interaction module
│   │   ├── client.ts                 # Stateless SDK wrapper
│   │   ├── rate-limiter.ts           # Rate limiting logic
│   │   └── index.ts                  # Public API
│   │
│   ├── logging/                      # Log parsing module
│   │   ├── reader.ts                 # readLogFile(path) → string
│   │   ├── parser.ts                 # parseLog(content) → LogEntry[]
│   │   ├── analyzer.ts               # analyzeLog(entries) → LogAnalysis
│   │   └── index.ts                  # Public API
│   │
│   ├── testing/                      # Test execution module
│   │   ├── runner.ts                 # runTest(test, deps) → TestResult
│   │   ├── strategies/               # Pluggable strategies
│   │   │   ├── intent-detection.ts   # assertIntentDetection(test, analysis)
│   │   │   ├── context-injection.ts  # assertContextInjection(test, analysis)
│   │   │   └── factory.ts            # getStrategy(category) → Strategy
│   │   ├── suites/                   # Test definitions
│   │   │   ├── intent-detection.ts
│   │   │   ├── context-injection.ts
│   │   │   └── cookie-helper.ts
│   │   └── index.ts                  # Public API
│   │
│   ├── assertions/                   # Assertion module
│   │   ├── ability.ts                # assertAbilityDetected(analysis, expected)
│   │   ├── logs.ts                   # assertLogContains(entries, text)
│   │   └── index.ts                  # Public API
│   │
│   └── reporting/                    # Reporting module
│       ├── vision-reporter.ts        # trackVisionProgress(results)
│       ├── console-formatter.ts      # formatResults(results) → string
│       └── index.ts                  # Public API
│
├── cli/                              # ⭐ CLI INTERFACE (thin layer)
│   ├── index.ts                      # Entry point
│   └── commands.ts                   # CLI commands
│
└── package.json
```

---

## Principles

### 1. Core = Stateless, Pure Functions

Everything in `core/` is a **pure function** - same input always gives same output:

```typescript
// ✅ GOOD: Pure function in core/utils/validators.ts
export function validateSessionId(id: string): ValidationResult {
  if (!id) return { valid: false, error: 'Empty ID' }
  if (id.includes('..')) return { valid: false, error: 'Path traversal' }
  return { valid: true, value: id }
}

// ✅ GOOD: Pure function in core/utils/parsers.ts
export function parseLogLine(line: string): LogEntry | null {
  const match = line.match(/^\[(.*?)\] \[(.*?)\] (.+)$/)
  if (!match) return null
  return { timestamp: match[1], level: match[2], message: match[3] }
}
```

**Core changes only when:**
- Adding new types
- Adding new pure utility functions
- Changing configuration values

---

### 2. Modules = Pluggable Features

Each module is **self-contained** and uses core functions:

```typescript
// modules/logging/parser.ts
import { parseLogLine } from '../../core/utils/parsers.js'
import type { LogEntry } from '../../core/types/log.types.js'

export function parseLogFile(content: string): LogEntry[] {
  return content
    .split('\n')
    .map(parseLogLine)
    .filter(entry => entry !== null)
}
```

**Each module exports a clean API:**

```typescript
// modules/logging/index.ts
export { parseLogFile } from './parser.js'
export { analyzeLogEntries } from './analyzer.js'
export { readAndAnalyzeLog } from './reader.js'
```

---

### 3. Stateless Functions with Dependency Injection

**No classes with state** - functions take dependencies explicitly:

```typescript
// ❌ BAD: Stateful class with hidden dependencies
class TestRunner {
  private client: SDKClient
  private parser: LogParser
  
  constructor() {
    this.client = new SDKClient()
    this.parser = new LogParser()
  }
  
  async runTest(test: Test) {
    // Uses this.client, this.parser (hidden dependencies)
  }
}

// ✅ GOOD: Stateless function with explicit dependencies
export async function runTest(
  test: Test,
  deps: {
    createSession: (title: string) => Promise<Session>
    sendPrompt: (sessionId: string, text: string) => Promise<void>
    analyzeLog: (sessionId: string) => Promise<LogAnalysis>
    assertTest: (test: Test, analysis: LogAnalysis) => AssertionResult
  }
): Promise<TestResult> {
  const session = await deps.createSession(test.name)
  await deps.sendPrompt(session.id, test.userPrompt)
  const analysis = await deps.analyzeLog(session.id)
  const assertions = deps.assertTest(test, analysis)
  
  return {
    test,
    passed: assertions.passed,
    sessionId: session.id
  }
}
```

---

### 4. Strategy Pattern (No Switch Statements)

```typescript
// ❌ BAD: Switch statement (hard to extend)
function runAssertions(test: Test, analysis: LogAnalysis) {
  switch (test.category) {
    case 'intent-detection':
      return runIntentDetectionAssertions(test, analysis)
    case 'context-injection':
      return runContextInjectionAssertions(test, analysis)
    default:
      throw new Error(`Unknown category: ${test.category}`)
  }
}

// ✅ GOOD: Strategy pattern (easy to extend)
// modules/testing/strategies/factory.ts
const strategies: Record<string, TestStrategy> = {
  'intent-detection': intentDetectionStrategy,
  'context-injection': contextInjectionStrategy,
  'cookie-helper': intentDetectionStrategy
}

export function getStrategy(category: string): TestStrategy {
  const strategy = strategies[category]
  if (!strategy) throw new Error(`Unknown category: ${category}`)
  return strategy
}

// To add new category: Just add to the map!
strategies['multi-turn-guidance'] = multiTurnGuidanceStrategy
```

---

## Decision Tree: Where Does This Function Go?

```
Is it a pure function with no dependencies?
  YES → core/utils/
  
Is it a type definition?
  YES → core/types/
  
Is it a configuration value?
  YES → core/config.ts
  
Does it interact with external system (SDK, filesystem)?
  YES → modules/{feature}/
  
Does it contain business logic for a specific feature?
  YES → modules/{feature}/
  
Is it user-facing (CLI, formatting)?
  YES → cli/
```

### Examples

| Function | Location | Reason |
|----------|----------|--------|
| `validateSessionId(id)` | `core/utils/validators.ts` | Pure function, no dependencies |
| `parseLogLine(line)` | `core/utils/parsers.ts` | Pure function, no dependencies |
| `TEST_CONFIG` | `core/config.ts` | Configuration constant |
| `SDKClient` interface | `core/types/sdk.types.ts` | Type definition |
| `createSession(title)` | `modules/sdk/client.ts` | Interacts with external SDK |
| `readLogFile(path)` | `modules/logging/reader.ts` | Interacts with filesystem |
| `analyzeLogEntries(entries)` | `modules/logging/analyzer.ts` | Business logic for logging |
| `assertAbilityDetected(...)` | `modules/assertions/ability.ts` | Business logic for assertions |
| `runTest(test, deps)` | `modules/testing/runner.ts` | Business logic for testing |
| `formatResults(results)` | `modules/reporting/console-formatter.ts` | Reporting feature |
| CLI commands | `cli/commands.ts` | User interface |

---

## Extending the Framework

### Adding a New Test Category

Example: Adding `multi-turn-guidance` test category

**Step 1: Define test suite**
```typescript
// modules/testing/suites/multi-turn-guidance.ts
import type { TestSuite } from '../../../core/types/test.types.js'

export const multiTurnGuidanceSuite: TestSuite = {
  category: 'multi-turn-guidance',
  description: 'Multi-turn guidance tests',
  tests: [
    {
      name: 'should provide guidance across multiple turns',
      userPrompt: 'Help me build a feature',
      expectedAbility: 'explore-codebase',
      assertions: { /* ... */ }
    }
  ]
}
```

**Step 2: Create strategy**
```typescript
// modules/testing/strategies/multi-turn-guidance.ts
import type { TestStrategy } from '../../../core/types/test.types.js'

export const multiTurnGuidanceStrategy: TestStrategy = {
  async assert(test, analysis) {
    // Your assertion logic
    return { passed: true, failures: [] }
  }
}
```

**Step 3: Register strategy**
```typescript
// modules/testing/strategies/factory.ts
import { multiTurnGuidanceStrategy } from './multi-turn-guidance.js'

const strategies: Record<string, TestStrategy> = {
  'intent-detection': intentDetectionStrategy,
  'context-injection': contextInjectionStrategy,
  'multi-turn-guidance': multiTurnGuidanceStrategy, // ✅ Just add this!
}
```

**That's it!** No changes to:
- Core utilities
- Test runner
- Other modules
- CLI

---

### Adding a New Module

Example: Adding a `caching` module

**Step 1: Create module directory**
```
modules/caching/
├── cache.ts          # Core caching logic
├── strategies/       # Different cache strategies
│   ├── memory.ts
│   └── redis.ts
└── index.ts          # Public API
```

**Step 2: Implement using core utilities**
```typescript
// modules/caching/cache.ts
import type { CacheConfig } from '../../core/types/cache.types.js'
import { validateCacheKey } from '../../core/utils/validators.js'

export function createCache(config: CacheConfig) {
  return {
    get: async (key: string) => { /* ... */ },
    set: async (key: string, value: unknown) => { /* ... */ }
  }
}
```

**Step 3: Export public API**
```typescript
// modules/caching/index.ts
export { createCache } from './cache.js'
export { memoryStrategy, redisStrategy } from './strategies/index.js'
```

**Step 4: Use in other modules**
```typescript
// modules/testing/runner.ts
import { createCache } from '../caching/index.js'

const cache = createCache({ strategy: 'memory' })
```

---

## Anti-Patterns

### ❌ Stateful Classes

```typescript
// ❌ BAD: Hidden state
class LogParser {
  private entries: LogEntry[] = []
  
  parse(content: string) {
    this.entries = content.split('\n').map(parseLogLine)
  }
  
  analyze() {
    return analyzeEntries(this.entries)
  }
}

// ✅ GOOD: Stateless functions
function parseLog(content: string): LogEntry[] {
  return content.split('\n').map(parseLogLine)
}

function analyzeLog(entries: LogEntry[]): LogAnalysis {
  return analyzeEntries(entries)
}
```

---

### ❌ Switch Statements for Extensibility

```typescript
// ❌ BAD: Must modify this file to add new category
switch (test.category) {
  case 'intent-detection': /* ... */
  case 'context-injection': /* ... */
  // Must add new case here!
}

// ✅ GOOD: Just add to map
const strategies = {
  'intent-detection': intentStrategy,
  'context-injection': contextStrategy,
  'new-category': newStrategy  // Just add this!
}
```

---

### ❌ Mixed Concerns in One File

```typescript
// ❌ BAD: log-parser.ts doing too much
export class LogParser {
  parseLogFile(content: string) { /* parsing */ }
  readLogFile(path: string) { /* file I/O */ }
  analyzeLog(entries: LogEntry[]) { /* analysis */ }
  validatePath(path: string) { /* security */ }
}

// ✅ GOOD: Separate by concern
// core/utils/parsers.ts
export function parseLogFile(content: string) { /* parsing */ }

// modules/logging/reader.ts
export function readLogFile(path: string) { /* file I/O */ }

// modules/logging/analyzer.ts
export function analyzeLog(entries: LogEntry[]) { /* analysis */ }

// core/utils/validators.ts
export function validatePath(path: string) { /* security */ }
```

---

### ❌ Hidden Dependencies

```typescript
// ❌ BAD: Hidden import
import { globalSDKClient } from './sdk-client.js'

export function runTest(test: Test) {
  return globalSDKClient.execute(test)  // Hidden dependency!
}

// ✅ GOOD: Explicit dependency
export function runTest(
  test: Test,
  sdkClient: SDKClient
) {
  return sdkClient.execute(test)  // Clear dependency
}
```

---

## Module Boundaries

### Core Module
**Purpose**: Pure functions, types, configuration
**Dependencies**: None
**Exports**: Pure utilities, type definitions, constants
**Changes when**: Adding new utilities, types, or config

### Feature Modules
**Purpose**: Implement specific features
**Dependencies**: Core only (not other modules)
**Exports**: Public API via index.ts
**Changes when**: Feature requirements change

### CLI Module
**Purpose**: User interface
**Dependencies**: Core + all feature modules
**Exports**: CLI commands
**Changes when**: User interface changes

---

## Best Practices

✅ **Core stays pure**: No side effects in core/
✅ **Modules are independent**: Don't import between modules
✅ **Functions take dependencies**: No hidden state
✅ **Strategy pattern for extensibility**: No switch statements
✅ **Each module exports clean API**: Use index.ts
✅ **Types in core**: Shared types live in core/types/
✅ **Config in core**: All constants in core/config.ts
✅ **Pure functions first**: Prefer pure over impure

---

## Quick Checklist

When adding new code:
- [ ] Is it pure? → Put in core/utils/
- [ ] Is it a type? → Put in core/types/
- [ ] Is it config? → Put in core/config.ts
- [ ] Does it interact with external system? → Put in modules/{feature}/
- [ ] Is it business logic? → Put in modules/{feature}/
- [ ] Is it user-facing? → Put in cli/
- [ ] Does it take dependencies explicitly? (no hidden state)
- [ ] Can I add new features without modifying existing code?

---

## Related Standards

- `code-quality.md` - General code quality standards
- `test-coverage.md` - Testing standards and patterns
- `security-patterns.md` - Security best practices

---

**Golden Rule**: If you need to modify existing code to add a new feature, the architecture needs improvement.
