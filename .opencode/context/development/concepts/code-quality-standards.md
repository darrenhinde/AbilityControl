# Concept: Code Quality Standards

**Core Idea**: Maintainable TypeScript code requires consistent naming conventions, strict type safety, explicit error handling, and security-first patterns. Standards prevent technical debt and ensure code remains extensible as features grow.

**Key Points**:
- **TypeScript strict mode** - Enable `"strict": true`, avoid `any`, use `unknown` with type guards
- **Naming conventions** - Classes: PascalCase, functions: camelCase, constants: UPPER_SNAKE_CASE, private methods: `_prefixed`
- **Error handling** - Explicit try/catch, custom error classes, never silent failures
- **File size limits** - Max 200-300 lines per file, extract when larger
- **Security first** - Validate all inputs, sanitize outputs, prevent injection attacks

---

## TypeScript Conventions

### Type Safety
```typescript
// ✅ Good - Strict types
function loadConfig(path: string): Config {
  const data: unknown = JSON.parse(readFileSync(path, 'utf-8'))
  return ConfigSchema.parse(data) // Zod validation
}

// ❌ Bad - Loose types
function loadConfig(path: string): any {
  return JSON.parse(readFileSync(path, 'utf-8'))
}
```

### Naming Patterns
```typescript
// Classes & Interfaces
class PatternMatcher { }
interface DetectionResult { }

// Functions & Methods
function detectTrigger() { }
async function loadAbilities() { }

// Constants
const MAX_FILE_SIZE = 1024 * 1024
const DEFAULT_CONFIG = { }

// Private Methods
class Loader {
  private _validatePath() { }
  private _sanitizeInput() { }
}
```

---

## Error Handling Patterns

### Custom Error Classes
```typescript
export class AbilityControlError extends Error {
  constructor(message: string, public code: string) {
    super(message)
    this.name = 'AbilityControlError'
  }
}

export class ValidationError extends AbilityControlError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR')
  }
}

export class SecurityError extends AbilityControlError {
  constructor(message: string) {
    super(message, 'SECURITY_ERROR')
  }
}
```

### Explicit Error Handling
```typescript
// ✅ Good - Explicit handling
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

// ❌ Bad - Silent failure
async function loadAbility(path: string): Promise<Ability | null> {
  try {
    const content = await readFile(path, 'utf-8')
    return AbilitySchema.parse(YAML.parse(content))
  } catch {
    return null // What went wrong? Lost context!
  }
}
```

---

## File Organization

### Directory Structure
```
packages/plugin/src/
├── core/           # Pure business logic (FP)
│   ├── abilities/
│   ├── detection/
│   ├── injection/
│   ├── execution/
│   ├── safety/
│   └── workflow/
├── adapters/       # Platform adapters (IO)
│   ├── opencode/
│   └── filesystem/
├── hooks/          # Event handlers
└── index.ts        # Entry point

packages/shared/src/
├── types/          # Shared types
└── schemas/        # Shared schemas
```

### File Size Rule
- **Target**: 100-200 lines per file
- **Max**: 300 lines (extract if larger)
- **Why**: Testability, readability, maintainability

---

## Security Standards

### Input Validation
```typescript
// ✅ Always validate with Zod
const ConfigSchema = z.object({
  abilityDirectories: z.array(
    z.string().refine(
      (path) => !path.includes('..') && !path.startsWith('/etc'),
      { message: "Invalid path" }
    )
  )
})
```

### Sanitization
```typescript
// ✅ Sanitize before logging
function sanitizeLogData(data: unknown): unknown {
  const sanitized = JSON.parse(JSON.stringify(data))
  const sensitiveKeys = ['password', 'token', 'secret', 'apiKey']
  
  const removeSensitive = (obj: any) => {
    for (const key in obj) {
      if (sensitiveKeys.some(k => key.toLowerCase().includes(k))) {
        obj[key] = '[REDACTED]'
      }
    }
  }
  
  removeSensitive(sanitized)
  return sanitized
}
```

---

## Testing Standards

### Unit Test Structure
```typescript
import { describe, it, expect, beforeEach } from 'vitest'

describe('PatternMatcher', () => {
  let matcher: PatternMatcher
  
  beforeEach(() => {
    matcher = new PatternMatcher()
  })
  
  describe('detectTrigger', () => {
    it('should match exact patterns', () => {
      const abilities = [{ name: 'test', triggers: [{ pattern: 'hello' }] }]
      const result = matcher.detectTrigger('hello', abilities)
      
      expect(result.matched).toBe(true)
      expect(result.ability?.name).toBe('test')
    })
  })
})
```

### Coverage Goals
- **Target**: 80% code coverage
- **Critical paths**: 100% coverage (security, validation)
- **Test types**: Unit tests, integration tests, E2E tests

---

## Documentation Standards

### JSDoc Comments
```typescript
/**
 * Detects which ability matches the user's message
 * 
 * @param message - The user's message text
 * @param abilities - List of available abilities
 * @returns Detection result with matched ability and confidence score
 * 
 * @example
 * ```typescript
 * const result = matcher.detectTrigger('hello world', abilities)
 * if (result.matched) {
 *   console.log(`Matched: ${result.ability.name}`)
 * }
 * ```
 */
detectTrigger(message: string, abilities: Ability[]): DetectionResult
```

---

## Performance Standards

### Caching Strategy
```typescript
class PatternMatcher {
  private compiledPatterns = new Map<string, RegExp>()
  private matchCache = new Map<string, DetectionResult>()
  
  // Cache compiled regex patterns
  private compilePattern(pattern: string): RegExp | null {
    if (this.compiledPatterns.has(pattern)) {
      return this.compiledPatterns.get(pattern)!
    }
    
    const regex = new RegExp(pattern, 'i')
    this.compiledPatterns.set(pattern, regex)
    return regex
  }
}
```

### Async Best Practices
```typescript
// ✅ Parallel operations
const [abilities, config] = await Promise.all([
  loadAbilities(directory),
  loadConfig(configPath)
])

// ❌ Sequential (slower)
const abilities = await loadAbilities(directory)
const config = await loadConfig(configPath)
```

---

## Validation Checklist

Before committing code:

- [ ] TypeScript strict mode enabled?
- [ ] All inputs validated with Zod?
- [ ] Errors handled explicitly (no silent failures)?
- [ ] Files under 300 lines?
- [ ] Security patterns applied (sanitization, validation)?
- [ ] Unit tests written (80% coverage)?
- [ ] JSDoc comments for public APIs?
- [ ] Performance optimizations (caching, async)?

---

**Reference**: See code review report for detailed examples and anti-patterns

**Related**:
- `examples/redos-protection.md` - Security example
- `examples/path-validation.md` - Security example
- `lookup/typescript-conventions.md` - Quick reference
- `lookup/file-organization.md` - Directory structure
- `errors/architecture-antipatterns.md` - What to avoid
