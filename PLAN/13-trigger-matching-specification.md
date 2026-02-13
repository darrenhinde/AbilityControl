# Trigger Matching Specification

## Purpose

This document specifies the trigger pattern matching algorithm, confidence scoring, tie-breaking rules, explicit invocation syntax, and performance requirements for ability detection.

## Related documents

- [11-interface-specifications.md](./11-interface-specifications.md) - TriggerPattern interface
- [12-mcp-protocol-specification.md](./12-mcp-protocol-specification.md) - ability_detect tool

---

## Overview

The trigger matching system evaluates user messages against ability trigger patterns to find the best match(es). It supports multiple pattern types, weighted scoring, and both implicit (semantic) and explicit (direct invocation) matching.

**Key requirements:**
- Deterministic scoring for the same inputs
- Fast evaluation (< 10ms for 1000 abilities)
- Clear confidence thresholds
- Explicit invocation support
- Graceful fallback when no match

---

## Pattern Types

### 1. Keyword Pattern

Exact or fuzzy keyword matching.

**Definition:**
```typescript
{
  type: 'keyword',
  pattern: 'write tests',
  weight: 0.9
}
```

**Matching Algorithm:**
1. Normalize message and pattern (lowercase, trim whitespace)
2. Check for exact substring match
3. Check for fuzzy match (Levenshtein distance ≤ 2 for words > 4 chars)
4. Return match score:
   - Exact match: `1.0 * weight`
   - Fuzzy match: `0.8 * weight`
   - No match: `0.0`

**Example:**
```typescript
const message = "Write tests for calculator";
const pattern = { type: 'keyword', pattern: 'write tests', weight: 0.9 };
// Result: exact match → score = 1.0 * 0.9 = 0.9
```

### 2. Regex Pattern

Regular expression matching.

**Definition:**
```typescript
{
  type: 'regex',
  pattern: '^(test|spec)\\s+.*',
  weight: 0.8
}
```

**Matching Algorithm:**
1. Compile regex pattern (cached)
2. Test against normalized message
3. Return match score:
   - Match: `1.0 * weight`
   - No match: `0.0`

**Example:**
```typescript
const message = "test the login flow";
const pattern = { type: 'regex', pattern: '^(test|spec)\\s+.*', weight: 0.8 };
// Result: match → score = 1.0 * 0.8 = 0.8
```

### 3. Semantic Pattern

Semantic similarity using embeddings or keyword overlap.

**Definition:**
```typescript
{
  type: 'semantic',
  pattern: 'testing and quality assurance',
  weight: 0.7
}
```

**Matching Algorithm (v1 - keyword overlap):**
1. Tokenize message and pattern into words
2. Remove stop words (the, a, an, is, etc.)
3. Calculate Jaccard similarity:
   - `J(A, B) = |A ∩ B| / |A ∪ B|`
4. Return match score:
   - `similarity * weight`

**Example:**
```typescript
const message = "help me with testing and validation";
const pattern = { type: 'semantic', pattern: 'testing and quality assurance', weight: 0.7 };
// Tokens (message): ['help', 'testing', 'validation']
// Tokens (pattern): ['testing', 'quality', 'assurance']
// Intersection: ['testing'] → 1
// Union: ['help', 'testing', 'validation', 'quality', 'assurance'] → 5
// Similarity: 1/5 = 0.2
// Score: 0.2 * 0.7 = 0.14
```

**Future Enhancement (v2 - embeddings):**
- Use sentence embeddings (e.g., all-MiniLM-L6-v2)
- Calculate cosine similarity
- Cache embeddings for all patterns
- Score: `cosineSimilarity * weight`

---

## Confidence Scoring Formula

For each ability, the **total confidence score** is the weighted sum of all matched triggers.

### Formula

```typescript
function calculateConfidence(
  message: string,
  triggers: TriggerPattern[],
  context?: SessionContext
): number {
  let totalScore = 0;
  
  for (const trigger of triggers) {
    const matchScore = evaluatePattern(message, trigger);
    
    // Context boost: +10% if context requirements are met
    let contextBoost = 1.0;
    if (trigger.requiresContext && context) {
      const contextMet = checkContextRequirements(trigger.requiresContext, context);
      if (contextMet) {
        contextBoost = 1.1;
      }
    }
    
    totalScore += matchScore * contextBoost;
  }
  
  // Normalize to [0, 1] by dividing by sum of all weights
  const maxPossibleScore = triggers.reduce((sum, t) => sum + t.weight, 0);
  const normalizedScore = Math.min(totalScore / maxPossibleScore, 1.0);
  
  return normalizedScore;
}
```

### Context Boost

If a trigger specifies `requiresContext`, apply a **10% boost** if the context requirements are satisfied.

**Example:**
```typescript
{
  type: 'keyword',
  pattern: 'run tests',
  weight: 0.9,
  requiresContext: ['package.json', 'test']
}
```

If `context.recentFiles` includes `package.json` and `context.cwd` contains `/tests/`, apply boost:
- Base score: `0.9`
- Boosted score: `0.9 * 1.1 = 0.99`

---

## Tie-Breaking Rules

When multiple abilities have the same confidence score, apply the following tie-breaking rules in order:

### 1. Execution Mode Priority
More restrictive modes take precedence:
- `strict` > `flexible` > `suggestive`

**Rationale:** Strict workflows indicate higher confidence in the defined process.

### 2. Trigger Count
Ability with more matched triggers wins.

**Rationale:** More trigger matches indicate broader alignment with user intent.

### 3. Recency
Most recently updated ability wins (based on `version` or `metadata.updatedAt`).

**Rationale:** Newer abilities may have improved trigger patterns.

### 4. Lexicographic Order
Sort by `abilityId` alphabetically.

**Rationale:** Deterministic fallback for complete ties.

### Tie-Breaking Algorithm

```typescript
function breakTie(
  a: AbilityCandidate,
  b: AbilityCandidate
): number {
  // 1. Mode priority
  const modePriority = { strict: 3, flexible: 2, suggestive: 1 };
  const modeDiff = modePriority[a.mode] - modePriority[b.mode];
  if (modeDiff !== 0) return modeDiff;
  
  // 2. Trigger count
  const triggerDiff = a.matchedTriggers.length - b.matchedTriggers.length;
  if (triggerDiff !== 0) return triggerDiff;
  
  // 3. Recency (version comparison)
  const versionDiff = compareVersions(a.abilityVersion, b.abilityVersion);
  if (versionDiff !== 0) return versionDiff;
  
  // 4. Lexicographic
  return a.abilityId.localeCompare(b.abilityId);
}
```

---

## Explicit Invocation Syntax

Users can explicitly invoke an ability by prefixing their message with `@ability-id`.

### Syntax

```
@<ability-id> <message>
```

**Examples:**
- `@testing-assistant write tests for calculator`
- `@code-reviewer review the last commit`
- `@doc-writer generate API documentation`

### Explicit Invocation Algorithm

```typescript
function detectExplicitInvocation(message: string): {
  abilityId: string | null;
  remainingMessage: string;
} {
  const explicitPattern = /^@([a-z0-9-]+)\s+(.*)$/;
  const match = message.match(explicitPattern);
  
  if (match) {
    return {
      abilityId: match[1],
      remainingMessage: match[2],
    };
  }
  
  return {
    abilityId: null,
    remainingMessage: message,
  };
}
```

### Explicit Invocation Behavior

If explicit invocation is detected:
1. **Check if ability exists:**
   - If yes → return with confidence `1.0` (maximum)
   - If no → return error: `Ability '@<ability-id>' not found`
2. **Skip implicit matching:**
   - Do not evaluate other abilities
3. **Use remaining message for context:**
   - Pass `remainingMessage` to ability context resolution

**Example:**
```typescript
const message = "@testing-assistant write tests for calculator";
const { abilityId, remainingMessage } = detectExplicitInvocation(message);
// abilityId: "testing-assistant"
// remainingMessage: "write tests for calculator"
// confidence: 1.0
```

---

## Fallback Behavior

When no ability matches above the minimum confidence threshold:

### 1. No Match Response

Return empty candidates array with metadata:

```typescript
{
  candidates: [],
  metadata: {
    totalAbilities: 50,
    evaluationDurationMs: 8,
    reason: 'no_match_above_threshold',
    threshold: 0.3
  }
}
```

### 2. Suggest Top Abilities

Optionally return top 3 abilities below threshold as suggestions:

```typescript
{
  candidates: [],
  suggestions: [
    {
      abilityId: 'testing-assistant',
      name: 'Testing Assistant',
      confidenceScore: 0.25,
      reason: 'below_threshold'
    },
    // ... up to 3
  ],
  metadata: {
    totalAbilities: 50,
    evaluationDurationMs: 8,
    reason: 'no_match_above_threshold',
    threshold: 0.3
  }
}
```

### 3. User Feedback

The client should:
- Inform user no ability matched
- Show suggestions (if any)
- Allow manual selection or continue without ability

---

## Pattern Evaluation Step-by-Step

### Full Algorithm

```typescript
function matchAbilities(
  message: string,
  abilities: AbilityDefinition[],
  context?: SessionContext,
  options: {
    maxCandidates: number;
    minConfidence: number;
  } = {
    maxCandidates: 5,
    minConfidence: 0.3,
  }
): AbilityMatchResult {
  const startTime = performance.now();
  
  // Step 1: Check for explicit invocation
  const { abilityId, remainingMessage } = detectExplicitInvocation(message);
  
  if (abilityId) {
    const ability = abilities.find(a => a.id === abilityId);
    if (!ability) {
      throw new Error(`Ability '@${abilityId}' not found`);
    }
    
    return {
      candidates: [{
        abilityId: ability.id,
        abilityVersion: ability.version,
        name: ability.name,
        description: ability.description,
        confidenceScore: 1.0,
        matchedTriggers: [],
        mode: ability.mode,
      }],
      metadata: {
        totalAbilities: abilities.length,
        evaluationDurationMs: performance.now() - startTime,
      },
    };
  }
  
  // Step 2: Evaluate all abilities
  const candidates: AbilityCandidate[] = [];
  
  for (const ability of abilities) {
    const confidence = calculateConfidence(
      message,
      ability.triggers,
      context
    );
    
    if (confidence >= options.minConfidence) {
      const matchedTriggers = ability.triggers
        .filter(t => evaluatePattern(message, t) > 0)
        .map(t => ({
          type: t.type,
          pattern: t.pattern,
          weight: t.weight,
        }));
      
      candidates.push({
        abilityId: ability.id,
        abilityVersion: ability.version,
        name: ability.name,
        description: ability.description,
        confidenceScore: confidence,
        matchedTriggers,
        mode: ability.mode,
      });
    }
  }
  
  // Step 3: Sort candidates by confidence (descending), then tie-breaking
  candidates.sort((a, b) => {
    const scoreDiff = b.confidenceScore - a.confidenceScore;
    if (Math.abs(scoreDiff) < 0.001) { // Floating point tolerance
      return breakTie(b, a);
    }
    return scoreDiff;
  });
  
  // Step 4: Return top N candidates
  const topCandidates = candidates.slice(0, options.maxCandidates);
  
  return {
    candidates: topCandidates,
    metadata: {
      totalAbilities: abilities.length,
      evaluationDurationMs: performance.now() - startTime,
    },
  };
}
```

---

## Performance Requirements

### Latency Targets

| Operation | Target | Maximum |
|-----------|--------|---------|
| Single pattern evaluation | < 1ms | 5ms |
| Full ability matching (1000 abilities) | < 10ms | 50ms |
| Regex compilation (cached) | < 0.1ms | 1ms |
| Semantic similarity (keyword overlap) | < 2ms | 10ms |
| Semantic similarity (embeddings, future) | < 5ms | 20ms |

### Optimization Strategies

1. **Pattern Caching:**
   - Cache compiled regex patterns
   - Cache tokenized semantic patterns
   - Invalidate cache on ability update

2. **Early Termination:**
   - Stop evaluating if top candidate reaches confidence 1.0
   - Skip remaining triggers if ability already exceeds max possible score

3. **Parallel Evaluation:**
   - Evaluate abilities in parallel (async/await with Promise.all)
   - Limit concurrency to CPU core count

4. **Index Optimization:**
   - Build inverted index: keyword → ability IDs
   - Pre-filter abilities by keyword index before full evaluation

**Example Index:**
```typescript
const keywordIndex = new Map<string, Set<string>>([
  ['test', new Set(['testing-assistant', 'test-runner'])],
  ['review', new Set(['code-reviewer', 'pr-assistant'])],
  // ...
]);
```

---

## Edge Cases

### 1. Empty Message

**Input:** `message = ""`

**Behavior:**
- Return no matches
- Do not evaluate any patterns
- Return reason: `empty_message`

### 2. Very Long Message

**Input:** `message.length > 10,000 characters`

**Behavior:**
- Truncate to first 10,000 characters
- Log warning
- Continue evaluation

### 3. No Abilities Loaded

**Input:** `abilities = []`

**Behavior:**
- Return no matches immediately
- Metadata: `totalAbilities: 0`

### 4. All Patterns Weight 0

**Input:** Ability with all triggers having `weight: 0`

**Behavior:**
- Confidence score will be `0.0`
- Will not match unless explicitly invoked

### 5. Multiple Explicit Invocations

**Input:** `@ability1 @ability2 do something`

**Behavior:**
- Treat as explicit invocation of `ability1`
- Remaining message: `@ability2 do something`

---

## Testing Requirements

### Unit Tests

1. **Pattern Evaluation:**
   - Keyword exact match
   - Keyword fuzzy match
   - Regex match
   - Semantic keyword overlap
   - No match scenarios

2. **Confidence Scoring:**
   - Single trigger match
   - Multiple trigger matches
   - Context boost application
   - Normalization to [0, 1]

3. **Tie-Breaking:**
   - Mode priority
   - Trigger count
   - Version comparison
   - Lexicographic fallback

4. **Explicit Invocation:**
   - Valid invocation
   - Invalid ability ID
   - No invocation

### Integration Tests

1. **End-to-End Matching:**
   - Match 1000 abilities in < 10ms
   - Correct ranking of multiple matches
   - Fallback behavior with no matches

2. **Performance Tests:**
   - Latency benchmarks for all targets
   - Memory usage with 10,000 abilities
   - Cache effectiveness

### Example Test Cases

```typescript
describe('Trigger Matching', () => {
  it('should match keyword pattern exactly', () => {
    const message = 'write tests for calculator';
    const pattern = { type: 'keyword', pattern: 'write tests', weight: 0.9 };
    const score = evaluatePattern(message, pattern);
    expect(score).toBe(0.9);
  });
  
  it('should apply context boost', () => {
    const message = 'run tests';
    const trigger = {
      type: 'keyword',
      pattern: 'run tests',
      weight: 0.8,
      requiresContext: ['package.json'],
    };
    const context = { recentFiles: ['package.json', 'src/index.ts'] };
    const score = calculateConfidence(message, [trigger], context);
    expect(score).toBeCloseTo(0.88); // 0.8 * 1.1
  });
  
  it('should handle explicit invocation', () => {
    const message = '@testing-assistant write tests';
    const result = detectExplicitInvocation(message);
    expect(result.abilityId).toBe('testing-assistant');
    expect(result.remainingMessage).toBe('write tests');
  });
  
  it('should break ties by mode priority', () => {
    const a = { confidenceScore: 0.9, mode: 'flexible', matchedTriggers: [1], abilityId: 'a' };
    const b = { confidenceScore: 0.9, mode: 'strict', matchedTriggers: [1], abilityId: 'b' };
    const sorted = [a, b].sort((x, y) => {
      if (Math.abs(x.confidenceScore - y.confidenceScore) < 0.001) {
        return breakTie(y, x);
      }
      return y.confidenceScore - x.confidenceScore;
    });
    expect(sorted[0].abilityId).toBe('b'); // strict wins
  });
});
```

---

## Validation Criteria

### Implementation Checklist

- [ ] Keyword pattern matching with exact and fuzzy support
- [ ] Regex pattern matching with caching
- [ ] Semantic pattern matching (keyword overlap or embeddings)
- [ ] Confidence scoring with normalization
- [ ] Context boost application
- [ ] Tie-breaking algorithm (all 4 rules)
- [ ] Explicit invocation detection
- [ ] Fallback behavior for no matches
- [ ] Performance optimization (caching, indexing)
- [ ] Edge case handling (empty message, no abilities, etc.)

### Performance Verification

Run benchmarks to verify:
- 1000 abilities matched in < 10ms (p95)
- Single pattern evaluation in < 1ms (p95)
- Memory usage < 50MB for 10,000 abilities

### Correctness Verification

Run test suite to verify:
- All pattern types evaluate correctly
- Confidence scores are deterministic
- Tie-breaking produces consistent ordering
- Explicit invocation takes precedence

---

## Future Enhancements

1. **Embedding-based Semantic Matching:**
   - Use sentence embeddings for better semantic understanding
   - Cache embeddings for all patterns
   - Fallback to keyword overlap if embeddings unavailable

2. **Learning from Feedback:**
   - Track user selections when multiple candidates match
   - Adjust trigger weights based on feedback
   - Suggest new triggers for frequently selected abilities

3. **Multi-language Support:**
   - Support trigger patterns in multiple languages
   - Use language detection for message
   - Match against language-specific patterns

4. **Context-aware Scoring:**
   - Weight recent topics more heavily
   - Consider file types in `recentFiles`
   - Boost abilities used in current project type
