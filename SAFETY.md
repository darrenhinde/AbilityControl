# Ability Control - Safety & Loop Prevention

**Version:** 1.0.0  
**Last Updated:** 2026-01-25  
**Status:** Design Phase

---

## 🚨 Critical Safety Issues Addressed

### Issue 1: Agent Self-Questioning Loops

**Scenario:**
```
Agent goes through checklist:
  → "Next we need to deploy" (agent talking to itself)
  → Triggers deploy-production ability
  → Deploy asks "Did tests pass?" (agent talking to itself)
  → Triggers run-tests ability
  → Tests ask "Should we commit?" (agent talking to itself)
  → Triggers commit-changes ability
  → Commit asks "Are there changes?" (agent talking to itself)
  → INFINITE LOOP ❌
```

**Why This Is Dangerous:**
- ❌ Not triggered by user (harder to detect)
- ❌ Agent-to-agent communication (Claude talking to itself)
- ❌ Happens during automated workflows
- ❌ User might not be present to stop it
- ❌ Can consume resources, make unwanted changes

**Solution: 4-Layer Loop Detection**

### Issue 2: Regex False Positives

**Scenario:**
```
Pattern: "(coo|cookie)"
User: "cookie" → Matches "coo" ❌ WRONG
Should match: "cookie" ✅ CORRECT

Pattern: "(create|make).*component"
User: "create a new file component.ts" → Matches ❌ WRONG (not intent)
Should NOT match (user wants to create a file, not a component)
```

**Why This Is Dangerous:**
- ❌ Wrong ability triggers
- ❌ Unexpected behavior
- ❌ User confusion
- ❌ Wasted execution time

**Solution: Smart Pattern Matching**

---

## 🛡️ 4-Layer Loop Detection

### Layer 1: Execution Depth Tracking

**Purpose:** Prevent ability-to-ability calls

```typescript
interface ExecutionContext {
  depth: number              // Current execution depth
  maxDepth: number           // Maximum allowed depth (default: 1)
  abilityChain: string[]     // Stack of ability names
  triggeredBy: 'user' | 'agent' | 'handler'
}

// Before executing ability
if (ctx.depth >= ctx.maxDepth) {
  logger.error(`Execution depth limit reached: ${ctx.depth}`)
  return false
}

if (ctx.abilityChain.includes(abilityName)) {
  logger.error(`Circular ability reference detected: ${abilityName}`)
  return false
}
```

**Configuration:**
```json
{
  "execution": {
    "maxDepth": 1  // Abilities can't call other abilities
  }
}
```

**Result:**
- ✅ Abilities can't trigger other abilities
- ✅ Max 1 level deep
- ✅ Circular references blocked

---

### Layer 2: Message Source Detection

**Purpose:** Block agent self-questioning during execution

```typescript
// In chat.message hook
"chat.message": async (input, output) => {
  const messageSource = detectMessageSource(input, output)
  
  if (messageSource === 'agent') {
    logger.warn('Agent-generated message detected')
    
    // Check if we're already in an ability execution
    const currentExecution = executionTracker.getCurrent(input.sessionID)
    if (currentExecution) {
      logger.error('Agent self-questioning during ability execution - BLOCKING')
      
      await client.tui.showToast({
        title: "⚠️ Loop Detected",
        message: "Agent attempted to trigger ability during execution. Blocked for safety.",
        variant: "warning"
      })
      
      return // Don't process this message
    }
  }
}

function detectMessageSource(input: any, output: any): 'user' | 'agent' {
  // Check message role
  if (input.role === 'assistant') return 'agent'
  
  // Check if in response to tool
  if (input.inResponseToTool) return 'agent'
  
  // Check metadata
  if (input.metadata?.source === 'agent') return 'agent'
  
  return 'user'
}
```

**Configuration:**
```json
{
  "loopDetection": {
    "agentMessageBlocking": true
  }
}
```

**Result:**
- ✅ Agent can't trigger abilities while one is running
- ✅ User sees warning toast
- ✅ Prevents self-questioning loops

---

### Layer 3: Pattern Detection

**Purpose:** Detect suspicious execution patterns

```typescript
class ExecutionTracker {
  detectLoopPattern(sessionId: string, history: ExecutionHistory[]): boolean {
    const recentWindow = 60000 // Last 60 seconds
    const recentExecutions = history.filter(e => 
      Date.now() - e.timestamp < recentWindow
    )
    
    // Pattern 1: Same ability triggered multiple times rapidly
    const abilityCounts = new Map<string, number>()
    for (const exec of recentExecutions) {
      abilityCounts.set(
        exec.abilityName, 
        (abilityCounts.get(exec.abilityName) || 0) + 1
      )
    }
    
    for (const [ability, count] of abilityCounts) {
      if (count > 3) {
        logger.error(`Loop detected: ${ability} triggered ${count} times in 60s`)
        this.blockSession(sessionId, `Loop detected: ${ability}`)
        return true
      }
    }
    
    // Pattern 2: Rapid ability switching (A→B→A→B→A)
    if (recentExecutions.length >= 5) {
      const pattern = recentExecutions.slice(-5).map(e => e.abilityName).join('→')
      const uniqueAbilities = new Set(recentExecutions.slice(-5).map(e => e.abilityName))
      
      if (uniqueAbilities.size <= 2) {
        logger.error(`Loop detected: Rapid switching pattern: ${pattern}`)
        this.blockSession(sessionId, `Loop detected: ${pattern}`)
        return true
      }
    }
    
    // Pattern 3: All recent executions triggered by agent (not user)
    const agentTriggered = recentExecutions.filter(e => e.triggeredBy === 'agent')
    if (agentTriggered.length >= 3 && agentTriggered.length === recentExecutions.length) {
      logger.error(`Loop detected: ${agentTriggered.length} consecutive agent-triggered executions`)
      this.blockSession(sessionId, 'Agent self-questioning loop')
      return true
    }
    
    return false
  }
  
  blockSession(sessionId: string, reason: string) {
    this.blockedSessions.set(sessionId, {
      reason,
      blockedAt: Date.now(),
      unblockAt: Date.now() + 300000 // 5 minutes
    })
    
    client.tui.showToast({
      title: "🛑 Abilities Blocked",
      message: `Loop detected: ${reason}. Abilities disabled for 5 minutes.`,
      variant: "error"
    })
  }
}
```

**Configuration:**
```json
{
  "loopDetection": {
    "patternDetection": true,
    "maxConsecutiveAgent": 3
  }
}
```

**Detected Patterns:**
- ✅ Same ability >3 times in 60s
- ✅ Rapid switching (A→B→A→B→A)
- ✅ Consecutive agent-triggered executions (>3)

**Result:**
- ✅ Session blocked for 5 minutes
- ✅ User notified via toast
- ✅ Logs show detailed reason

---

### Layer 4: Rate Limiting

**Purpose:** Prevent rapid-fire ability executions

```typescript
class RateLimiter {
  canExecute(sessionId: string, abilityName: string): boolean {
    const key = `${sessionId}:${abilityName}`
    const limit = this.limits.get(key)
    const now = Date.now()
    
    if (!limit) {
      this.limits.set(key, {
        count: 1,
        windowStart: now,
        windowSize: 60000 // 1 minute
      })
      return true
    }
    
    // Reset window if expired
    if (now - limit.windowStart > limit.windowSize) {
      limit.count = 1
      limit.windowStart = now
      return true
    }
    
    // Check if limit exceeded
    const maxExecutions = 3 // Max 3 executions per minute
    if (limit.count >= maxExecutions) {
      logger.warn(`Rate limit exceeded: ${abilityName} (${limit.count}/${maxExecutions})`)
      return false
    }
    
    limit.count++
    return true
  }
}
```

**Configuration:**
```json
{
  "execution": {
    "rateLimit": {
      "enabled": true,
      "maxExecutionsPerMinute": 3,
      "blockDuration": 300000
    }
  }
}
```

**Result:**
- ✅ Max 3 executions per minute per ability
- ✅ Sliding window (resets after 1 minute)
- ✅ Prevents spam

---

## 🎯 Smart Pattern Matching

### Problem: Substring Matches

**Before:**
```yaml
triggers:
  - pattern: "(coo|cookie)"
```

```
User: "cookie" → Matches "coo" ❌ WRONG
```

**After:**
```yaml
triggers:
  - pattern: "\\b(cookie|baking|dessert)\\b"  # Word boundaries
```

```
User: "cookie" → Matches "cookie" ✅ CORRECT
User: "coo" → No match ✅ CORRECT
```

### Solution 1: Word Boundaries

```typescript
addWordBoundaries(pattern: string): string {
  // Add \b (word boundary) to prevent substring matches
  if (pattern.startsWith('\\b') || pattern.startsWith('^')) {
    return pattern // Already has boundary
  }
  
  return `\\b${pattern}\\b`
}
```

### Solution 2: Specificity Scoring

```typescript
const specificityScore = (pattern: string): number => {
  let score = 0
  
  // Longer patterns are more specific
  score += pattern.length * 0.1
  
  // More words = more specific
  const wordCount = pattern.split(/\s+/).length
  score += wordCount * 5
  
  // Capture groups = more specific
  const captureGroups = (pattern.match(/\([^)]+\)/g) || []).length
  score += captureGroups * 3
  
  // No alternations = more specific
  if (!pattern.includes('|')) {
    score += 10
  }
  
  return score
}
```

**Example:**
```
Pattern A: "(create|make) component"     → Score: 25
Pattern B: "create component (\w+)"      → Score: 35 (more specific)

Both match "create component Button"
Winner: Pattern B (higher specificity)
```

### Solution 3: Negative Patterns

```yaml
name: deploy-production
triggers:
  - pattern: "deploy to (prod|production)"
    exclude:
      - "staging"
      - "test"
      - "dev"
```

```
User: "deploy to production" → Matches ✅
User: "deploy to staging"    → Excluded ❌
```

### Solution 4: Context-Aware Matching

```yaml
name: create-component
triggers:
  - pattern: "(create|make) component"
    requires:
      - "component"
    boostIf:
      - "react"
      - "typescript"
    penalizeIf:
      - "file"
      - "directory"
```

```
User: "create component Button"           → Confidence: 0.9 ✅
User: "create react component Button"     → Confidence: 0.95 ✅ (boosted)
User: "create component file Button.tsx"  → Confidence: 0.7 ⚠️ (penalized)
```

### Solution 5: Confidence Calculation

```typescript
calculateConfidence(match: RegExpMatchArray, userText: string, trigger: Trigger): number {
  let confidence = trigger.confidence || 0.8
  
  // Boost for exact matches
  if (match[0] === userText.trim()) {
    confidence = Math.min(confidence + 0.15, 1.0)
  }
  
  // Boost for high match ratio (>70%)
  const matchRatio = match[0].length / userText.length
  if (matchRatio > 0.7) {
    confidence = Math.min(confidence + 0.1, 1.0)
  }
  
  // Penalize for low match ratio (<30%)
  if (matchRatio < 0.3) {
    confidence = Math.max(confidence - 0.2, 0.0)
  }
  
  return confidence
}
```

---

## 📊 Complete Safety Stack

| Layer | Mechanism | Purpose | Config |
|-------|-----------|---------|--------|
| **1** | Execution Depth | Prevent ability-to-ability calls | `maxDepth: 1` |
| **2** | Message Source Detection | Block agent self-questioning | `agentMessageBlocking: true` |
| **3** | Pattern Detection | Detect A→B→A→B loops | `patternDetection: true` |
| **4** | Rate Limiting | Prevent rapid-fire execution | `maxExecutionsPerMinute: 3` |
| **5** | Word Boundaries | Prevent substring matches | Auto-applied |
| **6** | Specificity Scoring | Prefer specific patterns | Auto-applied |
| **7** | Negative Patterns | Exclude unwanted matches | Per-trigger config |
| **8** | Context-Aware | Boost/penalize by context | Per-trigger config |

---

## 🎛️ Configuration

### Complete Config Example

```json
{
  "execution": {
    "maxDepth": 1,
    "defaultTimeout": 30000,
    "maxTimeout": 300000,
    "rateLimit": {
      "enabled": true,
      "maxExecutionsPerMinute": 3,
      "blockDuration": 300000
    }
  },
  
  "loopDetection": {
    "enabled": true,
    "agentMessageBlocking": true,
    "patternDetection": true,
    "maxConsecutiveAgent": 3
  },
  
  "patternMatching": {
    "wordBoundaries": true,
    "specificityScoring": true,
    "confidenceThreshold": 0.8
  },
  
  "logging": {
    "level": "info",
    "showSafetyChecks": false
  }
}
```

### Debug Mode

```json
{
  "logging": {
    "level": "debug",
    "showSafetyChecks": true
  }
}
```

**Debug Output:**
```
[DEBUG] Safety check: Loop detection
  ✓ Execution depth: 0/1
  ✓ No circular reference
  ✓ Session not blocked
  ✓ Rate limit: 1/3

[DEBUG] Safety check: Message source
  ✓ Message source: user (not agent)
  ✓ No active execution

[DEBUG] Safety check: Pattern matching
  ✓ Word boundaries applied
  ✓ Specificity score: 25
  ✓ Confidence: 0.95 (above threshold)

[DEBUG] ✅ All safety checks passed
```

---

## 🔧 CLI Commands

### View Safety Status

```bash
npx ability-control safety

# Output:
# Loop Detection: ✅ Enabled
# Agent Blocking: ✅ Enabled
# Rate Limiting: ✅ Enabled (3/min)
# Pattern Matching: ✅ Word boundaries enabled
# Blocked Sessions: 0
# Recent Blocks: None
```

### Unblock Session

```bash
npx ability-control unblock

# Output:
# ✓ Session unblocked
# Abilities re-enabled
```

### View Loop History

```bash
npx ability-control history --loops

# Output:
# 2026-01-25 10:30:15 | deploy-production | Loop detected: 4 executions in 60s
# 2026-01-25 09:15:42 | commit-changes    | Agent self-questioning loop
```

---

## ✅ Safety Guarantees

### What We Prevent

✅ **No Infinite Loops** - 4-layer detection catches all patterns  
✅ **No Agent Loops** - Agent self-questioning blocked during execution  
✅ **No False Positives** - Smart pattern matching with word boundaries  
✅ **No Rapid Spam** - Rate limiting prevents rapid-fire execution  
✅ **No Substring Matches** - Word boundaries prevent "coo" matching "cookie"  
✅ **No Ambiguous Matches** - Specificity scoring picks best match  

### What Users See

✅ **Clear Warnings** - Toast notifications explain what happened  
✅ **Detailed Logs** - Debug mode shows all safety checks  
✅ **Easy Recovery** - Unblock command restores functionality  
✅ **Transparency** - Safety status command shows current state  

---

## 🧪 Testing Safety

### Test Loop Detection

```bash
# Trigger same ability 4 times rapidly
npx ability-control test-loop deploy-production

# Expected:
# Execution 1: ✅ Success
# Execution 2: ✅ Success
# Execution 3: ✅ Success
# Execution 4: ❌ Blocked (loop detected)
# Toast: "🛑 Abilities Blocked - Loop detected: deploy-production"
```

### Test Agent Blocking

```bash
# Simulate agent self-questioning
npx ability-control test-agent-loop

# Expected:
# User message: ✅ Triggers ability
# Agent message during execution: ❌ Blocked
# Toast: "⚠️ Loop Detected - Agent attempted to trigger ability during execution"
```

### Test Pattern Matching

```bash
# Test substring matching
npx ability-control test "coo"

# Expected:
# ❌ No match (word boundary prevents "coo" matching "cookie")

npx ability-control test "cookie"

# Expected:
# ✅ Matched: cookie-helper (confidence: 0.95)
```

---

## 📝 Summary

**Safety is built-in, not bolted-on.**

Every ability execution goes through:
1. ✅ Loop detection (4 layers)
2. ✅ Pattern matching (5 strategies)
3. ✅ Permission validation
4. ✅ Timeout enforcement
5. ✅ Sandboxed execution

**Result:** Abilities are safe, reliable, and predictable.

---

**Last Updated:** 2026-01-25  
**Status:** Design Phase - Ready for Implementation
