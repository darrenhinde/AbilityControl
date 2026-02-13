# Safety Mechanisms

**Core Idea**: 8-layer safety stack prevents infinite loops, false positives, and dangerous operations. Includes loop prevention (4 layers) and pattern matching improvements (4 strategies).

**Last Updated**: 2026-01-27

---

## Key Points

- **Loop prevention**: 4 layers (depth tracking, message source detection, pattern detection, rate limiting)
- **Pattern matching**: 4 strategies (word boundaries, specificity scoring, negative patterns, context-aware)
- **Security**: Path traversal prevention, file extension whitelist, state sanitization
- **Timeout enforcement**: Global workflow timeout (default 5 minutes)
- **Permission boundaries**: Explicit tool/path allowlists per ability

---

## 8-Layer Safety Stack

| Layer | Mechanism | Purpose |
|-------|-----------|---------|
| **1** | Execution Depth | Prevent ability-to-ability calls (max depth: 1) |
| **2** | Message Source Detection | Block agent self-questioning during execution |
| **3** | Pattern Detection | Detect A→B→A→B loops, same ability spam |
| **4** | Rate Limiting | Max 3 executions per minute per ability |
| **5** | Word Boundaries | Prevent substring matches ("coo" vs "cookie") |
| **6** | Specificity Scoring | Prefer more specific patterns |
| **7** | Negative Patterns | Exclude unwanted matches |
| **8** | Context-Aware | Boost/penalize by context words |

---

## Loop Prevention Examples

### Layer 1: Execution Depth
```typescript
// Max 1 level deep - abilities can't call other abilities
if (ctx.depth >= ctx.maxDepth) {
  logger.error(`Execution depth limit reached: ${ctx.depth}`)
  return false
}
```

### Layer 2: Message Source Detection
```typescript
// Block agent self-questioning during execution
if (messageSource === 'agent' && currentExecution) {
  logger.error('Agent self-questioning during ability execution - BLOCKING')
  showToast("⚠️ Loop Detected")
  return // Don't process this message
}
```

### Layer 3: Pattern Detection
```typescript
// Detect same ability >3 times in 60s
if (count > 3) {
  logger.error(`Loop detected: ${ability} triggered ${count} times in 60s`)
  blockSession(sessionId, `Loop detected: ${ability}`)
}
```

### Layer 4: Rate Limiting
```typescript
// Max 3 executions per minute per ability
const maxExecutions = 3
if (limit.count >= maxExecutions) {
  logger.warn(`Rate limit exceeded: ${abilityName}`)
  return false
}
```

---

## Security Features

**Path Traversal Prevention**:
```typescript
// Block ../../../etc/passwd attacks
if (handlerPath.includes('..') || handlerPath.startsWith('/')) {
  throw new Error('Path traversal detected')
}
```

**File Extension Whitelist**:
```typescript
// Only .ts and .js handlers allowed
if (!handlerPath.endsWith('.ts') && !handlerPath.endsWith('.js')) {
  throw new Error('Only .ts and .js files are allowed')
}
```

**State Sanitization**:
```typescript
// Sanitize workflow IDs to prevent path traversal
const sanitized = abilityName.replace(/[^a-zA-Z0-9-_]/g, '-')
```

---

## Test Coverage

**✅ Security Tests: 12/12 passing**
- Path traversal prevention (6 tests)
- State persistence protection (4 tests)
- Race condition prevention (2 tests)

**Test Location**: `packages/plugin/src/workflow/__tests__/security-validation.test.ts`

---

## Reference

- **Design docs**: `docs/design/SAFETY.md`
- **Security fixes**: `SECURITY-FIXES.md`
- **Implementation**: `packages/plugin/src/workflow/handler-executor.ts`

**Related**:
- [ability-control.md](ability-control.md) - Overall architecture
- [workflow-orchestration.md](workflow-orchestration.md) - Workflow system
- [../lookup/test-coverage.md](../lookup/test-coverage.md) - Testing status
