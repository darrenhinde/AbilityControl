# Errors: Architecture Anti-Patterns

**Purpose**: Common architectural mistakes that reduce maintainability, testability, and extensibility.

---

## 1. God Object (Large Files)

### Symptom
- Single file with 300+ lines
- Multiple responsibilities mixed together
- Hard to test, hard to understand

### Example
```typescript
// ❌ src/index.ts (353 lines)
const AbilityControl: Plugin = async (ctx) => {
  // Ability loading logic (50 lines)
  // Pattern detection logic (80 lines)
  // Context injection logic (60 lines)
  // Event handling logic (70 lines)
  // Logging logic (40 lines)
  // Hook implementations (53 lines)
}
```

### Impact
- **Testability**: Can't unit test individual components
- **Maintainability**: Hard to find specific logic
- **Extensibility**: Adding features increases complexity

### Solution
```typescript
// ✅ Extract orchestrator pattern
// src/index.ts (50 lines)
const AbilityControl: Plugin = async (ctx) => {
  const orchestrator = new AbilityOrchestrator(ctx)
  await orchestrator.initialize()
  
  return {
    "chat.message": (input, output) => orchestrator.handleChatMessage(input, output)
  }
}

// src/orchestrator.ts (200 lines)
export class AbilityOrchestrator {
  constructor(private deps: Dependencies) {}
  
  async handleChatMessage(input, output) {
    // Coordinated logic here
  }
}
```

**Reference**: Single Responsibility Principle (SOLID)

---

## 2. Tight Coupling (No Dependency Injection)

### Symptom
- Classes instantiate their own dependencies
- Hard to mock for testing
- Can't swap implementations

### Example
```typescript
// ❌ Tight coupling
export class AbilityOrchestrator {
  private matcher: PatternMatcher
  private loader: AbilityLoader
  
  constructor() {
    // Hard-coded dependencies
    this.matcher = new PatternMatcher()
    this.loader = new AbilityLoader()
  }
}

// Can't test with mock matcher/loader!
```

### Impact
- **Testability**: Can't inject mocks
- **Flexibility**: Can't swap implementations
- **Reusability**: Tied to specific implementations

### Solution
```typescript
// ✅ Dependency injection
export class AbilityOrchestrator {
  constructor(
    private matcher: PatternMatcher,
    private loader: AbilityLoader,
    private logger: Logger
  ) {}
}

// Easy to test with mocks
const orchestrator = new AbilityOrchestrator(
  mockMatcher,
  mockLoader,
  mockLogger
)
```

**Reference**: Dependency Inversion Principle (SOLID)

---

## 3. Silent Failures (No Error Handling)

### Symptom
- Try/catch blocks that swallow errors
- Functions return `null` on failure
- No logging of failures

### Example
```typescript
// ❌ Silent failure
async function loadAbility(path: string): Promise<Ability | null> {
  try {
    const content = await readFile(path, 'utf-8')
    return AbilitySchema.parse(YAML.parse(content))
  } catch {
    return null // What went wrong? Lost context!
  }
}
```

### Impact
- **Debuggability**: Can't diagnose issues
- **Reliability**: Failures go unnoticed
- **User experience**: No feedback on errors

### Solution
```typescript
// ✅ Explicit error handling
async function loadAbility(path: string): Promise<Ability> {
  try {
    const content = await readFile(path, 'utf-8')
    return AbilitySchema.parse(YAML.parse(content))
  } catch (error) {
    if (error instanceof ZodError) {
      throw new ValidationError(`Invalid ability: ${error.message}`)
    }
    throw new FileReadError(`Failed to read: ${path}`)
  }
}

// Caller can handle errors appropriately
try {
  const ability = await loadAbility(path)
} catch (error) {
  logger.error('Failed to load ability', error)
  showToast('Error loading ability')
}
```

**Reference**: Fail-fast principle

---

## 4. No Error Boundaries

### Symptom
- Errors crash entire plugin
- No graceful degradation
- Poor user experience

### Example
```typescript
// ❌ No error boundary
"chat.message": async (input, output) => {
  // If this throws, plugin crashes
  await orchestrator.handleChatMessage(input, output)
}
```

### Impact
- **Reliability**: One error breaks everything
- **User experience**: Plugin becomes unusable
- **Debugging**: Hard to isolate failures

### Solution
```typescript
// ✅ Error boundary wrapper
export class ErrorHandler {
  static async wrap<T>(
    fn: () => Promise<T>,
    context: string,
    logger: Logger
  ): Promise<T | null> {
    try {
      return await fn()
    } catch (error) {
      await logger.error(context, error)
      
      // Show user-friendly error
      if (error instanceof ValidationError) {
        showToast('Configuration error', error.message)
      } else {
        showToast('Unexpected error', 'Check logs for details')
      }
      
      return null
    }
  }
}

// Usage
"chat.message": async (input, output) => {
  await ErrorHandler.wrap(
    () => orchestrator.handleChatMessage(input, output),
    "chat.message hook",
    logger
  )
}
```

**Reference**: Defensive programming

---

## 5. Type Assertions (`as any`)

### Symptom
- Excessive use of `as any` or `as unknown`
- Bypassing TypeScript type checking
- Runtime type errors

### Example
```typescript
// ❌ Type assertions everywhere
const parts = output.parts as any[]
const textPart = parts.find((p: any) => p.type === "text")
const text = textPart.text as string
```

### Impact
- **Type safety**: Lost compile-time checks
- **Refactoring**: Breaking changes not caught
- **Documentation**: Types don't reflect reality

### Solution
```typescript
// ✅ Proper type definitions
interface MessagePart {
  type: "text" | "image" | "tool_use"
  text?: string
  image?: unknown
  tool_use?: unknown
}

interface ChatMessageOutput {
  parts: MessagePart[]
}

// Type-safe usage
const parts = output.parts as MessagePart[]
const textPart = parts.find(p => p.type === "text")
const text = textPart?.text ?? ""
```

**Reference**: TypeScript strict mode

---

## 6. No Caching (Performance Issues)

### Symptom
- Regex compiled on every message
- Files read repeatedly
- Expensive operations not memoized

### Example
```typescript
// ❌ No caching
detectTrigger(message: string, abilities: Ability[]): DetectionResult {
  for (const ability of abilities) {
    for (const trigger of ability.triggers) {
      // Compiles regex EVERY TIME
      const regex = new RegExp(trigger.pattern, "i")
      const match = message.match(regex)
    }
  }
}
```

### Impact
- **Performance**: 10x slower than necessary
- **Scalability**: Degrades with more abilities
- **User experience**: Noticeable lag

### Solution
```typescript
// ✅ Cache compiled patterns
export class PatternMatcher {
  private compiledPatterns = new Map<string, RegExp>()
  
  private compilePattern(pattern: string): RegExp {
    if (this.compiledPatterns.has(pattern)) {
      return this.compiledPatterns.get(pattern)!
    }
    
    const regex = new RegExp(pattern, "i")
    this.compiledPatterns.set(pattern, regex)
    return regex
  }
}
```

**Reference**: Memoization pattern

---

## 7. No Tests (Untestable Code)

### Symptom
- 0% test coverage
- Code not designed for testing
- Manual testing only

### Example
```typescript
// ❌ Untestable (tight coupling, no DI)
export class AbilityOrchestrator {
  constructor() {
    this.matcher = new PatternMatcher()
    this.loader = new AbilityLoader()
  }
  
  async detectAbility(message: string) {
    // Can't test without real file system
    const abilities = await this.loader.loadAbilities('./abilities')
    return this.matcher.detectTrigger(message, abilities)
  }
}
```

### Impact
- **Reliability**: Bugs not caught early
- **Refactoring**: Fear of breaking things
- **Documentation**: Tests as examples missing

### Solution
```typescript
// ✅ Testable (DI, pure functions)
export class AbilityOrchestrator {
  constructor(
    private matcher: PatternMatcher,
    private loader: AbilityLoader
  ) {}
  
  async detectAbility(message: string, abilities: Ability[]) {
    return this.matcher.detectTrigger(message, abilities)
  }
}

// Easy to test
describe('AbilityOrchestrator', () => {
  it('should detect abilities', async () => {
    const mockMatcher = { detectTrigger: vi.fn() }
    const orchestrator = new AbilityOrchestrator(mockMatcher, mockLoader)
    
    await orchestrator.detectAbility('test', mockAbilities)
    
    expect(mockMatcher.detectTrigger).toHaveBeenCalled()
  })
})
```

**Reference**: Test-Driven Development (TDD)

---

## 8. Duplicate Logic (DRY Violation)

### Symptom
- Same detection logic in multiple hooks
- Copy-pasted code
- Inconsistent behavior

### Example
```typescript
// ❌ Duplicate logic
"chat.message": async (input, output) => {
  // Detection logic here (50 lines)
}

"event": async ({ event }) => {
  // Same detection logic copied (50 lines)
}
```

### Impact
- **Maintainability**: Fix bugs in multiple places
- **Consistency**: Logic can diverge
- **Code size**: Unnecessary duplication

### Solution
```typescript
// ✅ Extract shared method
export class AbilityOrchestrator {
  private async detectAndInject(message: string) {
    // Shared logic here
  }
}

"chat.message": async (input, output) => {
  await orchestrator.detectAndInject(input.message)
}

"event": async ({ event }) => {
  await orchestrator.detectAndInject(event.message)
}
```

**Reference**: Don't Repeat Yourself (DRY)

---

## Detection Checklist

Review code for these anti-patterns:

- [ ] Files over 200 lines? (God object)
- [ ] Hard-coded dependencies? (Tight coupling)
- [ ] Try/catch returns null? (Silent failures)
- [ ] No error boundaries in hooks? (No error handling)
- [ ] Using `as any`? (Type assertions)
- [ ] Regex compiled repeatedly? (No caching)
- [ ] No unit tests? (Untestable code)
- [ ] Copy-pasted logic? (DRY violation)

---

## Refactoring Priority

| Anti-Pattern | Priority | Impact | Effort |
|--------------|----------|--------|--------|
| Silent failures | P0 | High | Low |
| No error boundaries | P0 | High | Low |
| God object | P1 | High | Medium |
| Tight coupling | P1 | Medium | Medium |
| No caching | P1 | Medium | Low |
| Type assertions | P2 | Low | Low |
| No tests | P1 | High | High |
| Duplicate logic | P2 | Low | Low |

---

**Related**:
- `concepts/code-quality-standards.md` - What to do instead
- `guides/refactoring-workflow.md` - How to fix
- `lookup/file-organization.md` - Proper structure
