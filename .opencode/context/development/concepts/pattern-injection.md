# Pattern Detection & Context Injection

**Core Idea**: Monitors user messages for regex patterns, calculates confidence scores, and injects matched ability context into Claude's system prompt. Makes context always available without manual tool calls.

**Last Updated**: 2026-01-27

---

## Key Points

- **Pattern matching**: Uses regex with word boundaries to prevent false positives ("cookie" not "coo")
- **Confidence scoring**: Based on pattern length, match position, specificity (0.0-1.0)
- **System prompt injection**: Uses `experimental.chat.system.transform` hook to modify Claude's instructions
- **Context loading**: Loads external markdown files, hints, tools, constraints
- **No manual calls**: Claude doesn't need to remember or invoke tools - context is pre-loaded

---

## How It Works

```
User: "I want to write tests"
  ↓
Pattern Matcher checks all abilities
  ↓
Match found: testing-assistant (0.95 confidence)
  ↓
Load context: hints + testing-guide.md + tools
  ↓
Inject into Claude's system prompt
  ↓
Claude sees context immediately
```

---

## Pattern Matching Example

```typescript
// pattern-matcher.ts
class PatternMatcher {
  detectTrigger(message: string, abilities: Ability[]): DetectionResult {
    for (const ability of abilities) {
      for (const trigger of ability.triggers) {
        const regex = new RegExp(trigger.pattern, "i")
        const match = message.match(regex)
        
        if (match) {
          const confidence = this.calculateConfidence(trigger.pattern, match)
          return { matched: true, ability, confidence }
        }
      }
    }
    return { matched: false, ability: null, confidence: 0 }
  }
}
```

---

## Context Injection Example

```typescript
// index.ts - Plugin hook
"experimental.chat.system.transform": async (input, output) => {
  if (currentAbilityContext) {
    output.system.push(`
# ⚡ Active Ability

${currentAbilityContext}

**IMPORTANT**: Follow the context hints, use available tools, respect constraints.
`)
  }
}
```

---

## Smart Pattern Matching

**Word Boundaries**: Prevents substring matches
```yaml
# Before: "(coo|cookie)" matches "coo" ❌
# After: "\\b(cookie|baking)\\b" only matches full words ✅
```

**Specificity Scoring**: Prefers more specific patterns
```
Pattern A: "(create|make) component"     → Score: 25
Pattern B: "create component (\\w+)"     → Score: 35 (wins)
```

**Context-Aware**: Boosts/penalizes based on keywords
```yaml
triggers:
  - pattern: "(create|make) component"
    boostIf: ["react", "typescript"]    # +0.05 confidence
    penalizeIf: ["file", "directory"]   # -0.1 confidence
```

---

## Reference

- **Implementation**: `packages/plugin/src/pattern-matcher.ts`
- **Context formatting**: `packages/plugin/src/context-formatter.ts`
- **Context loading**: `packages/plugin/src/context-file-loader.ts`

**Related**:
- [ability-control.md](ability-control.md) - Overall architecture
- [safety-mechanisms.md](safety-mechanisms.md) - Loop prevention
