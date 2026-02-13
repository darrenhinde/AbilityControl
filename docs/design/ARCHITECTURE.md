# Ability Control - Design Philosophy & Architecture

**Version:** 1.0.0  
**Last Updated:** 2026-01-25  
**Status:** Design Phase

---

## 🎯 Core Principles

### 1. **Complement, Don't Replace**
Abilities work **alongside** existing OpenCode features:
- **Skills** - Provide detailed instructions (manual invocation via `mcp_skill`)
- **Commands** - Execute workflows (manual invocation via `/command`)
- **Abilities** - Auto-detect intent and orchestrate (automatic invocation)

**Key Insight:** Abilities are the **orchestration layer** that ties everything together.

### 1b. **Isolated Instances**
Each ability activation creates an **isolated instance** with:
- ✅ **Dedicated session state** - No cross-contamination between abilities
- ✅ **Lifecycle management** - Activate → Execute → Complete → Cleanup
- ✅ **Context isolation** - Each instance has its own context
- ✅ **Execution tracking** - Progress, status, metrics per instance
- ✅ **Auto-cleanup** - Expired instances removed automatically

**Key Insight:** Abilities are **self-contained, stateful instances**, not global singletons.

### 2. **Isolation & Safety**
Every ability runs in isolation with:
- ✅ **No ability-to-ability calls** (prevents infinite loops)
- ✅ **Execution depth limit** (max 1 level deep)
- ✅ **Timeout enforcement** (default 30s, max 5min)
- ✅ **Permission boundaries** (explicit tool/path allowlists)
- ✅ **Sandboxed execution** (handlers can't modify other abilities)

### 3. **Flexibility with Guardrails**
Abilities are flexible enough to handle complex workflows but safe enough to prevent chaos:
- ✅ **Reference files** (skills, commands, handlers, schemas)
- ✅ **Validate inputs** (Zod schemas, regex extraction)
- ✅ **Track progress** (long-running tasks visible to user)
- ✅ **Fail gracefully** (errors don't crash OpenCode)

### 4. **Observable & Debuggable**
Users can always see what's happening:
- ✅ **Real-time progress** (toast notifications, logs)
- ✅ **Execution traces** (debug mode shows every step)
- ✅ **Test mode** (dry-run without side effects)
- ✅ **Validation reports** (check abilities before running)

### 5. **Shareable & Versionable**
Abilities are first-class artifacts:
- ✅ **Semantic versioning** (track breaking changes)
- ✅ **Registry support** (publish/install from day 1)
- ✅ **Git-friendly** (YAML + TypeScript, easy to diff)
- ✅ **Team collaboration** (share via npm, git, or registry)

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                         User Input                          │
│                  "create component Button"                  │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              STAGE 1: Regex Pattern Matcher                │
│  • Fast keyword/pattern filtering (~1-5ms)                 │
│  • Checks all ability triggers                             │
│  • Returns 0-N candidate abilities                         │
│  • Extracts parameters from regex                          │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              STAGE 2: LLM Intent Validator                 │
│  • Smart semantic validation (~100-300ms)                  │
│  • Validates each candidate with context awareness         │
│  • Detects negation, wrong context, ambiguity              │
│  • Returns best match with confidence + reasoning          │
│  • Can suggest better abilities                            │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                  Conflict Resolver                          │
│  • Filters by LLM confidence threshold (0.7)               │
│  • Picks highest confidence match                          │
│  • Prompts user if ambiguous                               │
│  • Uses LLM reasoning to explain choice                    │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   Ability Executor                          │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ 1. Load Ability Definition (YAML)                    │   │
│  │ 2. Inject Context (hints, tools, constraints)        │   │
│  │ 3. Load Skill (if referenced)                        │   │
│  │ 4. Execute Handler (if defined)                      │   │
│  │ 5. Execute Workflow (if multi-step)                  │   │
│  │ 6. Track Progress (long-running tasks)               │   │
│  │ 7. Return Results                                    │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Execution Flow (Updated Architecture)

### Complete Flow (Detection → Activation → Execution → Completion)

```
┌─────────────────────────────────────────────────────────────┐
│ 1. DETECTION (chat.message hook - BEFORE Claude sees it)   │
├─────────────────────────────────────────────────────────────┤
│ User Message                                                │
│     ↓                                                       │
│ Regex Filter (1-5ms) → Candidates                          │
│     ↓                                                       │
│ LLM Validation (100-300ms) → Best Match                    │
│     ↓                                                       │
│ Ability Detected ✅                                         │
└─────────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. ACTIVATION (chat.message hook)                          │
├─────────────────────────────────────────────────────────────┤
│ Create Ability Instance                                    │
│     ↓                                                       │
│ Store in Session State                                     │
│     ↓                                                       │
│ Show Toast: "⚡ Ability Activated"                         │
│     ↓                                                       │
│ Status: 'active'                                           │
└─────────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. CONTEXT INJECTION (system.transform hook)               │
├─────────────────────────────────────────────────────────────┤
│ Get Active Instance from Session                           │
│     ↓                                                       │
│ Format Ability Context (hints, tools, constraints)         │
│     ↓                                                       │
│ Inject into System Prompt (NOT user message)               │
│     ↓                                                       │
│ Claude Receives Modified System Prompt                     │
└─────────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. EXECUTION (Claude responds with injected context)       │
├─────────────────────────────────────────────────────────────┤
│ If Handler: Execute TypeScript function                    │
│     ↓                                                       │
│ If Workflow: Execute steps sequentially                    │
│     ↓                                                       │
│ Track Progress, Prevent Drift                              │
│     ↓                                                       │
│ Update Instance Status                                     │
└─────────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────────┐
│ 5. COMPLETION (workflow/handler completes)                 │
├─────────────────────────────────────────────────────────────┤
│ Mark Instance as 'completed'                               │
│     ↓                                                       │
│ Remove from Session State                                  │
│     ↓                                                       │
│ Clear Context from System Prompt                           │
│     ↓                                                       │
│ Show Toast: "✅ Ability Completed"                         │
│     ↓                                                       │
│ Log Metrics (duration, success, etc.)                      │
└─────────────────────────────────────────────────────────────┘
```

### Key Architectural Decisions

**1. System Prompt Injection (Not Message Injection)**
```typescript
// ❌ OLD: Modify user message (hacky)
"chat.message": async (input, output) => {
  textPart.text += `\n\n# Active Ability\n${context}`
}

// ✅ NEW: Inject into system prompt (clean)
"chat.message": async (input, output) => {
  const detection = await matcher.detectTrigger(userText, abilities)
  if (detection.matched) {
    instanceManager.activate(sessionId, detection.ability)
  }
}

"experimental.chat.system.transform": async (input, output) => {
  const instance = instanceManager.getActive(sessionId)
  if (instance) {
    output.system.push(formatAbilityContext(instance.ability))
  }
}
```

**Why System Prompt?**
- ✅ User message unchanged (cleaner)
- ✅ Context not visible in chat history
- ✅ Can be updated/removed per turn
- ✅ Better drift prevention
- ✅ Cleaner separation of concerns

**2. Instance-Based State Management**
```typescript
// Each ability activation = new instance
const instance: AbilityInstance = {
  id: generateId(),
  ability: detectedAbility,
  sessionId: sessionId,
  activatedAt: Date.now(),
  status: 'active',
  context: { /* extracted params */ },
  workflow: { /* workflow state */ }
}

// Store in session-specific state
instanceManager.activate(sessionId, ability)

// Retrieve active instance
const active = instanceManager.getActive(sessionId)

// Complete and cleanup
instanceManager.complete(instance.id)
```

**Why Instances?**
- ✅ Isolated execution (no cross-contamination)
- ✅ Lifecycle management (activate → complete)
- ✅ Progress tracking (workflow state)
- ✅ Auto-cleanup (expired instances)
- ✅ Concurrent abilities (future)

---

## 🧠 LLM-Based Intent Validation (NEW)

### Why LLM Validation?

**Problem with Regex-Only:**
- ❌ False positives (matches keywords without understanding context)
- ❌ No negation detection ("I don't want to bake" still matches "bake")
- ❌ No semantic understanding ("cookie storage" vs "baking cookies")
- ❌ Can't suggest better abilities

**Solution: Two-Stage Detection**
- ✅ Stage 1 (Regex): Fast filtering (1-5ms)
- ✅ Stage 2 (LLM): Smart validation (100-300ms)
- ✅ Total latency: ~105-305ms (acceptable)
- ✅ Cost: ~$0.00025 per validation (negligible)

### Architecture

```typescript
// packages/plugin/src/llm-intent-validator.ts

export class LLMIntentValidator {
  /**
   * Validate if user's message truly matches the ability's intent
   */
  async validateIntent(
    userMessage: string,
    ability: Ability,
    allAbilities: Ability[]
  ): Promise<IntentValidationResult> {
    
    // Build validation prompt
    const prompt = `
You are an intent validation system.

User Message: "${userMessage}"

Candidate Ability:
  Name: ${ability.name}
  Description: ${ability.description}
  Examples: ${ability.triggers.flatMap(t => t.examples).join(', ')}

Available Abilities:
${allAbilities.map(a => `- ${a.name}: ${a.description}`).join('\n')}

Determine if the user's message truly matches this ability's intent.

Respond in JSON:
{
  "isMatch": true/false,
  "confidence": 0.0-1.0,
  "reasoning": "Brief explanation",
  "suggestedAbility": "ability-name or null"
}
`
    
    // Call LLM (Claude Haiku for speed)
    const response = await this.callLLM(prompt)
    
    // Parse and return
    return this.parseValidationResponse(response)
  }
}
```

### Enhanced Pattern Matcher

```typescript
// packages/plugin/src/pattern-matcher.ts

export class PatternMatcher {
  /**
   * Two-stage detection: Regex filter + LLM validation
   */
  async detectTrigger(
    message: string, 
    abilities: Ability[],
    options: {
      useLLMValidation?: boolean
      llmConfidenceThreshold?: number
    } = {}
  ): Promise<DetectionResult> {
    
    // STAGE 1: Regex filtering (fast)
    const candidates = this.regexFilter(message, abilities)
    
    if (candidates.length === 0) {
      return { matched: false, ability: null, confidence: 0 }
    }

    // Skip LLM if only one candidate with high confidence
    if (candidates.length === 1 && candidates[0].confidence > 0.9) {
      return candidates[0]
    }

    // STAGE 2: LLM validation (smart)
    if (options.useLLMValidation && this.llmValidator) {
      return await this.llmValidation(
        message, 
        candidates, 
        abilities, 
        options.llmConfidenceThreshold || 0.7
      )
    }

    // Fallback: Return best regex match
    return candidates[0]
  }
}
```

### Ability Search/Discovery

```typescript
// packages/plugin/src/ability-search.ts

export class AbilitySearchEngine {
  /**
   * Search for abilities that match user's intent
   * Allows Claude to discover abilities dynamically
   */
  async searchAbilities(
    query: string,
    abilities: Ability[],
    topK: number = 3
  ): Promise<AbilitySearchResult[]> {
    
    const prompt = `
You are an ability search engine.

User Query: "${query}"

Available Abilities:
${abilities.map((a, i) => `
${i + 1}. ${a.name}
   Description: ${a.description}
   Examples: ${a.triggers.flatMap(t => t.examples).join(', ')}
`).join('\n')}

Find the top ${topK} abilities that best match the query.

Respond in JSON:
{
  "results": [
    {
      "abilityName": "ability-name",
      "relevance": 0.0-1.0,
      "reasoning": "Why this ability matches"
    }
  ]
}
`
    
    const response = await this.callLLM(prompt)
    const parsed = JSON.parse(response)
    
    return parsed.results.map(r => ({
      ability: abilities.find(a => a.name === r.abilityName)!,
      relevance: r.relevance,
      reasoning: r.reasoning
    }))
  }
}
```

### Configuration

```json
{
  "llmValidation": {
    "enabled": true,
    "threshold": 0.7,
    "model": "claude-3-haiku-20240307",
    "maxCandidates": 3,
    "timeout": 5000,
    "fallbackToRegex": true,
    "caching": {
      "enabled": true,
      "ttl": 3600000
    }
  },
  
  "abilitySearch": {
    "enabled": true,
    "topK": 3,
    "caching": {
      "enabled": true,
      "ttl": 3600000
    }
  }
}
```

### Performance Optimization

**Caching Strategy:**
```typescript
// Cache LLM validations to reduce API calls
const cacheKey = `${userMessage}:${ability.name}`
const cached = cache.get(cacheKey)
if (cached) {
  return cached // ~0ms (instant)
}

const result = await llmValidator.validateIntent(...)
cache.set(cacheKey, result, { ttl: 3600000 }) // 1 hour
return result
```

**Skip LLM for High-Confidence Regex:**
```typescript
// If regex confidence > 0.9, skip LLM validation
if (candidates.length === 1 && candidates[0].confidence > 0.9) {
  return candidates[0] // Save ~100-300ms
}
```

**Validate Only Top Candidates:**
```typescript
// Validate only top 3 candidates (not all)
const topCandidates = candidates.slice(0, 3)
const validations = await Promise.all(
  topCandidates.map(c => llmValidator.validateIntent(...))
)
```

### Benefits

1. **Smarter Detection**
   - Understands context and semantics
   - Detects negation ("I don't want to...")
   - Prevents false positives
   - Suggests better abilities

2. **Ability Discovery**
   - Claude can search abilities dynamically
   - No need to remember all abilities
   - Natural language queries work

3. **Better UX**
   - Fewer wrong ability activations
   - More accurate intent detection
   - Claude can explain why an ability was chosen

4. **Extensible**
   - Easy to add new abilities (LLM learns from examples)
   - No complex regex engineering
   - Natural language patterns work better

---

## 🎯 Context Drift Prevention (CRITICAL FEATURE)

### The Problem: Context Drift

```
User: "Create a login component"
    ↓
Claude: "I'll create a login component..."
    ↓
Claude: "Now let me also add authentication..." ❌ DRIFT!
    ↓
Claude: "And I should add a database..." ❌ DRIFT!
    ↓
Claude: "And deploy to production..." ❌ DRIFT!
    ↓
Result: Claude went way beyond the original task!
```

### How Abilities Prevent Drift

**1. Focused System Prompt Injection**

```typescript
// When ability activates, inject focused context
"experimental.chat.system.transform": async (input, output) => {
  const instance = instanceManager.getActive(sessionId)
  
  if (instance) {
    output.system.push(`
# ⚡ Active Ability: ${instance.ability.name}

## Context Hints:
${instance.ability.context.hints.map(h => `- ${h}`).join('\n')}

## Constraints:
${instance.ability.context.constraints.map(c => `- ${c}`).join('\n')}

⚠️ IMPORTANT:
- Focus ONLY on the task described above
- Do NOT add features not explicitly requested
- Do NOT start new tasks without user approval
- Ask user before deviating from the plan
`)
  }
}
```

**Example:**
```yaml
name: create-component
context:
  hints:
    - User wants to create a React component
    - Focus ONLY on component creation
    - Do NOT add authentication, database, or deployment
  
  constraints:
    - Only create component files (*.tsx, *.test.tsx)
    - Do not modify other parts of the codebase
    - Ask user before adding extra features
    - Stay focused on component creation
```

**Result:**
```
User: "Create a login component"
    ↓
System Prompt: "Focus ONLY on component creation. Do NOT add auth/db/deployment."
    ↓
Claude: "I'll create LoginComponent.tsx and LoginComponent.test.tsx"
    ↓
Claude: "Component created. Would you like me to add authentication?" ✅ ASKS FIRST!
    ↓
Result: Claude stays focused, asks before deviating!
```

**2. Workflow Enforcement**

```typescript
// If ability has workflow, inject workflow state into system prompt
if (instance.workflow) {
  output.system.push(`
⚠️ WORKFLOW IN PROGRESS: ${instance.ability.name}

Current Step: ${instance.workflow.currentStep.name} (${instance.workflow.currentStepIndex + 1}/${instance.workflow.totalSteps})
Completed Steps: ${instance.workflow.completedSteps.join(', ')}
Remaining Steps: ${instance.workflow.remainingSteps.join(', ')}

CRITICAL RULES:
- Complete current step before proceeding
- Do NOT skip steps or change order
- Do NOT start new tasks outside this workflow
- Do NOT deviate from the workflow plan
- Ask user before adding steps not in the workflow
`)
}
```

**Example:**
```yaml
name: deploy-production
workflow:
  enforceOrder: true
  allowDeviation: false
  
  steps:
    - name: run-tests
      description: Run full test suite
    - name: build-app
      description: Build production bundle
    - name: deploy
      description: Deploy to production server
```

**Result:**
```
User: "Deploy to production"
    ↓
System Prompt: "WORKFLOW IN PROGRESS. Current: run-tests (1/3). Do NOT skip steps."
    ↓
Claude: "Running tests..." ✅
    ↓
System Prompt: "WORKFLOW IN PROGRESS. Current: build-app (2/3). Do NOT skip steps."
    ↓
Claude: "Building app..." ✅
    ↓
System Prompt: "WORKFLOW IN PROGRESS. Current: deploy (3/3). Do NOT skip steps."
    ↓
Claude: "Deploying..." ✅
    ↓
Result: Claude follows workflow exactly, no drift!
```

**3. Drift Detection (Already Implemented)**

```typescript
// From workflow/drift-prevention.ts
const driftCheck = orchestrator.getDriftPrevention().shouldBlockAction(
  sessionId,
  userText,
  abilities
)

if (driftCheck.blocked) {
  // Inject warning into system prompt
  output.system.push(`
⚠️ DRIFT DETECTED

Workflow in progress: ${driftCheck.workflow.abilityName}
Current step: ${driftCheck.workflow.currentStepName}
User message: "${userText}"

IMPORTANT:
- This message appears unrelated to the current workflow
- Complete the current workflow before starting new tasks
- If user wants to cancel, ask them explicitly
- Do NOT start new abilities while workflow is active

Suggested response: "${driftCheck.suggestion}"
`)
  
  // Block new ability activation
  return
}
```

**Example:**
```
User: "Deploy to production"
    ↓
Workflow starts: deploy-production (step 1/3: run-tests)
    ↓
User: "Create a new component" ❌ UNRELATED!
    ↓
Drift Detection: "User message unrelated to deploy workflow"
    ↓
System Prompt: "⚠️ DRIFT DETECTED. Workflow in progress. Complete or cancel first."
    ↓
Claude: "I notice you're asking about creating a component, but we're currently deploying to production. Would you like me to finish the deployment first, or cancel it?" ✅
    ↓
Result: Claude catches drift, asks user to clarify!
```

### Benefits

1. **Focused Execution**
   - Abilities inject focused context
   - Claude stays on task
   - No over-engineering

2. **Workflow Enforcement**
   - Steps executed in order
   - No skipping or deviating
   - Progress tracked

3. **Drift Detection**
   - Unrelated messages caught
   - User asked to clarify
   - Workflow protected

4. **Better UX**
   - Predictable behavior
   - Faster execution
   - Less confusion

---

## 🛡️ Safety Mechanisms

### 1. **Loop Prevention**

#### Problem 1: Ability Triggers Another Ability
Ability triggers another ability, which triggers another, infinitely.

#### Problem 2: Agent Self-Questioning Loop
Agent goes through checklist → asks itself "next we need to deploy" → triggers deploy ability → asks itself "did tests pass?" → triggers test ability → asks itself "should we commit?" → infinite loop.

**This is MORE DANGEROUS because:**
- Not triggered by user input (harder to detect)
- Agent-to-agent communication (Claude talking to itself)
- Can happen during automated workflows
- User might not even be present

**Solution: Multi-Layer Loop Detection**

#### Layer 1: Execution Depth Tracking

```typescript
interface ExecutionContext {
  depth: number              // Current execution depth
  maxDepth: number           // Maximum allowed depth (default: 1)
  abilityChain: string[]     // Stack of ability names
  startTime: number          // Execution start timestamp
  timeoutMs: number          // Maximum execution time
  sessionId: string          // OpenCode session ID
  messageId: string          // Current message ID
  triggeredBy: 'user' | 'agent' | 'handler'  // Who triggered this?
}

// Before executing ability
function canExecuteAbility(ctx: ExecutionContext, abilityName: string): boolean {
  // Check depth limit
  if (ctx.depth >= ctx.maxDepth) {
    logger.error(`Execution depth limit reached: ${ctx.depth}`)
    return false
  }
  
  // Check for circular reference
  if (ctx.abilityChain.includes(abilityName)) {
    logger.error(`Circular ability reference detected: ${abilityName}`)
    return false
  }
  
  // Check timeout
  const elapsed = Date.now() - ctx.startTime
  if (elapsed >= ctx.timeoutMs) {
    logger.error(`Execution timeout: ${elapsed}ms`)
    return false
  }
  
  return true
}
```

#### Layer 2: Message Source Detection

**Key Insight:** Distinguish between user messages and agent messages.

```typescript
// In chat.message hook
"chat.message": async (input, output) => {
  // Detect message source
  const messageSource = detectMessageSource(input, output)
  
  if (messageSource === 'agent') {
    // Agent is talking to itself - BE VERY CAREFUL
    logger.warn('Agent-generated message detected', {
      sessionId: input.sessionID,
      messageId: input.messageID
    })
    
    // Check if we're already in an ability execution
    const currentExecution = executionTracker.getCurrent(input.sessionID)
    if (currentExecution) {
      logger.error('Agent self-questioning during ability execution - BLOCKING')
      
      // Show warning to user
      await client.tui.showToast({
        title: "⚠️ Loop Detected",
        message: "Agent attempted to trigger ability during execution. Blocked for safety.",
        variant: "warning"
      })
      
      return // Don't process this message
    }
  }
  
  // Continue with normal processing...
}

function detectMessageSource(input: any, output: any): 'user' | 'agent' {
  // Check if message came from user or agent
  // User messages have specific properties that agent messages don't
  
  // Option 1: Check message role
  if (input.role === 'assistant') {
    return 'agent'
  }
  
  // Option 2: Check if message is in response to tool execution
  if (input.inResponseToTool) {
    return 'agent'
  }
  
  // Option 3: Check message metadata
  if (input.metadata?.source === 'agent') {
    return 'agent'
  }
  
  return 'user'
}
```

#### Layer 3: Execution Tracking (Session-Wide)

**Track all ability executions per session to detect patterns.**

```typescript
class ExecutionTracker {
  private executions: Map<string, ExecutionHistory[]> = new Map()
  
  track(sessionId: string, execution: ExecutionRecord) {
    if (!this.executions.has(sessionId)) {
      this.executions.set(sessionId, [])
    }
    
    const history = this.executions.get(sessionId)!
    history.push({
      abilityName: execution.abilityName,
      timestamp: Date.now(),
      triggeredBy: execution.triggeredBy,
      messageId: execution.messageId
    })
    
    // Check for suspicious patterns
    this.detectLoopPattern(sessionId, history)
  }
  
  detectLoopPattern(sessionId: string, history: ExecutionHistory[]): boolean {
    const recentWindow = 60000 // Last 60 seconds
    const now = Date.now()
    
    const recentExecutions = history.filter(e => 
      now - e.timestamp < recentWindow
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
    // Block all ability executions for this session
    this.blockedSessions.set(sessionId, {
      reason,
      blockedAt: Date.now(),
      unblockAt: Date.now() + 300000 // 5 minutes
    })
    
    // Notify user
    client.tui.showToast({
      title: "🛑 Abilities Blocked",
      message: `Loop detected: ${reason}. Abilities disabled for 5 minutes.`,
      variant: "error"
    })
  }
  
  isBlocked(sessionId: string): boolean {
    const block = this.blockedSessions.get(sessionId)
    if (!block) return false
    
    if (Date.now() > block.unblockAt) {
      this.blockedSessions.delete(sessionId)
      return false
    }
    
    return true
  }
}
```

#### Layer 4: Rate Limiting

**Prevent rapid-fire ability executions.**

```typescript
class RateLimiter {
  private limits: Map<string, RateLimit> = new Map()
  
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
    "maxDepth": 1,           // Abilities can't call other abilities
    "defaultTimeout": 30000, // 30 seconds
    "maxTimeout": 300000,    // 5 minutes max
    "rateLimit": {
      "enabled": true,
      "maxExecutionsPerMinute": 3,
      "blockDuration": 300000  // 5 minutes
    }
  },
  "loopDetection": {
    "enabled": true,
    "agentMessageBlocking": true,  // Block agent self-questioning
    "patternDetection": true,      // Detect A→B→A→B patterns
    "maxConsecutiveAgent": 3       // Max consecutive agent-triggered executions
  }
}
```

#### Summary: Loop Prevention Strategy

**4-Layer Defense:**
1. **Execution Depth** - Max 1 level deep (no ability-to-ability calls)
2. **Message Source Detection** - Block agent self-questioning during execution
3. **Pattern Detection** - Detect rapid switching, same ability spam, agent loops
4. **Rate Limiting** - Max 3 executions per minute per ability

**User Experience:**
- User sees toast: "⚠️ Loop Detected - Abilities blocked for 5 minutes"
- Logs show detailed loop detection reason
- User can manually unblock: `npx ability-control unblock`

### 2. **Improved Pattern Matching**

#### Problem: Regex False Positives

**Issue 1: Substring Matching**
```
Pattern: "(coo|cookie)"
User: "cookie"  → Matches "coo" (confidence: 0.8) ❌ WRONG
Should match: "cookie" (confidence: 1.0) ✅
```

**Issue 2: Greedy Matching**
```
Pattern: "(create|make).*component"
User: "create a new component"  → Matches ✅
User: "create a new file component.ts" → Matches ❌ WRONG (not intent)
```

**Issue 3: Similar Terms**
```
Ability 1: "(deploy|ship) to prod"
Ability 2: "(deploy|ship) to staging"
User: "deploy to production" → Both match! Conflict!
```

#### Solution: Smarter Pattern Matching

**Strategy 1: Word Boundary Enforcement**

```typescript
class PatternMatcher {
  detectTrigger(userText: string, abilities: Ability[]): DetectionResult {
    const results: DetectionResult[] = []
    
    for (const ability of abilities) {
      for (const trigger of ability.triggers) {
        // Add word boundaries to prevent substring matches
        const pattern = this.addWordBoundaries(trigger.pattern)
        const regex = new RegExp(pattern, 'i')
        
        const match = userText.match(regex)
        if (match) {
          // Calculate confidence based on match quality
          const confidence = this.calculateConfidence(match, userText, trigger)
          
          results.push({
            matched: true,
            ability,
            confidence,
            extractedParams: this.extractParams(match, trigger)
          })
        }
      }
    }
    
    // Sort by confidence (highest first)
    results.sort((a, b) => b.confidence - a.confidence)
    
    return results[0] || { matched: false, ability: null, confidence: 0 }
  }
  
  addWordBoundaries(pattern: string): string {
    // Add \b (word boundary) to prevent substring matches
    // "(coo|cookie)" → "\b(coo|cookie)\b"
    
    // But be smart about it - don't break existing boundaries
    if (pattern.startsWith('\\b') || pattern.startsWith('^')) {
      return pattern // Already has boundary
    }
    
    return `\\b${pattern}\\b`
  }
  
  calculateConfidence(
    match: RegExpMatchArray,
    userText: string,
    trigger: Trigger
  ): number {
    let confidence = trigger.confidence || 0.8
    
    // Boost confidence for exact matches
    if (match[0] === userText.trim()) {
      confidence = Math.min(confidence + 0.15, 1.0)
    }
    
    // Boost confidence for longer matches (more specific)
    const matchLength = match[0].length
    const textLength = userText.length
    const matchRatio = matchLength / textLength
    
    if (matchRatio > 0.7) {
      confidence = Math.min(confidence + 0.1, 1.0)
    }
    
    // Penalize short matches in long text (likely false positive)
    if (matchRatio < 0.3) {
      confidence = Math.max(confidence - 0.2, 0.0)
    }
    
    return confidence
  }
}
```

**Strategy 2: Specificity Scoring**

```typescript
// More specific patterns get higher priority
const specificityScore = (pattern: string): number => {
  let score = 0
  
  // Longer patterns are more specific
  score += pattern.length * 0.1
  
  // Patterns with more words are more specific
  const wordCount = pattern.split(/\s+/).length
  score += wordCount * 5
  
  // Patterns with capture groups are more specific
  const captureGroups = (pattern.match(/\([^)]+\)/g) || []).length
  score += captureGroups * 3
  
  // Patterns with exact words (not alternations) are more specific
  const hasAlternation = pattern.includes('|')
  if (!hasAlternation) {
    score += 10
  }
  
  return score
}

// When multiple abilities match, use specificity as tiebreaker
if (results.length > 1) {
  const topConfidence = results[0].confidence
  const ties = results.filter(r => 
    Math.abs(r.confidence - topConfidence) < 0.05
  )
  
  if (ties.length > 1) {
    // Use specificity to break tie
    ties.sort((a, b) => {
      const scoreA = specificityScore(a.ability.triggers[0].pattern)
      const scoreB = specificityScore(b.ability.triggers[0].pattern)
      return scoreB - scoreA
    })
    
    return ties[0]
  }
}
```

**Strategy 3: Negative Patterns (Exclusions)**

```yaml
name: deploy-production
triggers:
  - pattern: "deploy to (prod|production)"
    confidence: 0.9
    
    # Exclude patterns that should NOT match
    exclude:
      - "staging"
      - "test"
      - "dev"
    
    examples:
      - "deploy to production"  # ✅ Matches
      - "deploy to prod"        # ✅ Matches
      - "deploy to staging"     # ❌ Excluded
```

```typescript
// Check exclusions
if (trigger.exclude) {
  for (const exclusion of trigger.exclude) {
    if (userText.toLowerCase().includes(exclusion.toLowerCase())) {
      logger.debug(`Pattern matched but excluded: ${exclusion}`)
      continue // Skip this trigger
    }
  }
}
```

**Strategy 4: Context-Aware Matching**

```yaml
name: create-component
triggers:
  - pattern: "(create|make) (a |an |)component"
    confidence: 0.9
    
    # Require certain words to be present
    requires:
      - "component"
    
    # Boost confidence if these words are present
    boostIf:
      - "react"
      - "typescript"
      - "tsx"
    
    # Lower confidence if these words are present
    penalizeIf:
      - "file"
      - "directory"
      - "folder"
```

```typescript
// Apply context-aware scoring
let confidence = trigger.confidence || 0.8

// Check required words
if (trigger.requires) {
  for (const required of trigger.requires) {
    if (!userText.toLowerCase().includes(required.toLowerCase())) {
      return null // Required word missing - no match
    }
  }
}

// Boost confidence
if (trigger.boostIf) {
  for (const boostWord of trigger.boostIf) {
    if (userText.toLowerCase().includes(boostWord.toLowerCase())) {
      confidence = Math.min(confidence + 0.05, 1.0)
    }
  }
}

// Penalize confidence
if (trigger.penalizeIf) {
  for (const penaltyWord of trigger.penalizeIf) {
    if (userText.toLowerCase().includes(penaltyWord.toLowerCase())) {
      confidence = Math.max(confidence - 0.1, 0.0)
    }
  }
}
```

**Strategy 5: Machine Learning (Future)**

```typescript
// Train a simple classifier on examples
class MLPatternMatcher {
  private model: TFModel
  
  async train(abilities: Ability[]) {
    const trainingData = []
    
    for (const ability of abilities) {
      for (const trigger of ability.triggers) {
        // Positive examples
        if (trigger.examples) {
          for (const example of trigger.examples) {
            trainingData.push({
              text: example,
              label: ability.name,
              confidence: 1.0
            })
          }
        }
        
        // Negative examples (from other abilities)
        // ...
      }
    }
    
    // Train model
    this.model = await trainClassifier(trainingData)
  }
  
  async predict(userText: string): Promise<DetectionResult> {
    const prediction = await this.model.predict(userText)
    
    return {
      matched: prediction.confidence > 0.8,
      ability: this.findAbility(prediction.label),
      confidence: prediction.confidence
    }
  }
}
```

#### Recommended Approach

**Phase 1 (Now):** Word boundaries + Specificity scoring  
**Phase 2:** Negative patterns + Context-aware matching  
**Phase 3:** Machine learning (if needed)

**Example: Fixed "coo" vs "cookie" Issue**

```yaml
# Before (problematic)
triggers:
  - pattern: "(coo|cookie)"

# After (fixed)
triggers:
  - pattern: "\\b(cookie|baking|dessert)\\b"  # Word boundaries
    exclude: ["coo"]  # Explicit exclusion
    requires: ["cookie"]  # Must contain "cookie"
```

### 3. **Permission Boundaries**

**Problem:** Ability executes dangerous operations (delete files, run arbitrary commands).

**Solution: Explicit Allowlists**

```yaml
name: create-component
permissions:
  allowedTools:
    - write              # Can write files
    - read               # Can read files
    - glob               # Can search files
  
  allowedPaths:
    - src/components/**  # Can only write to components directory
    - src/types/**       # Can write types
  
  deniedPaths:
    - node_modules/**    # Cannot modify dependencies
    - .git/**            # Cannot modify git
  
  requireConfirmation: false  # Auto-execute without user confirmation
```

**Enforcement:**
```typescript
async function validateToolExecution(
  ability: Ability,
  tool: string,
  params: any
): Promise<ValidationResult> {
  // Check if tool is allowed
  if (!ability.permissions?.allowedTools?.includes(tool)) {
    return {
      valid: false,
      error: `Tool '${tool}' not allowed by ability '${ability.name}'`
    }
  }
  
  // Check if path is allowed (for file operations)
  if (params.filePath) {
    const allowed = ability.permissions?.allowedPaths?.some(pattern =>
      minimatch(params.filePath, pattern)
    )
    
    const denied = ability.permissions?.deniedPaths?.some(pattern =>
      minimatch(params.filePath, pattern)
    )
    
    if (denied || !allowed) {
      return {
        valid: false,
        error: `Path '${params.filePath}' not allowed by ability '${ability.name}'`
      }
    }
  }
  
  return { valid: true }
}
```

### 4. **Timeout Enforcement**

**Problem:** Handler runs forever, blocking OpenCode.

**Solution: Timeout Wrapper**

```typescript
async function executeWithTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs: number,
  abilityName: string
): Promise<T> {
  return Promise.race([
    fn(),
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(
        `Ability '${abilityName}' timed out after ${timeoutMs}ms`
      )), timeoutMs)
    )
  ])
}
```

### 5. **Sandboxed Execution**

**Problem:** Handler modifies other abilities or plugin code.

**Solution: Read-Only Ability Access**

```typescript
// Handlers receive read-only ability context
interface HandlerContext {
  ability: Readonly<Ability>     // Cannot modify ability definition
  params: Record<string, any>    // Extracted parameters
  client: PluginClient           // OpenCode client (tools, tui)
  logger: Logger                 // Scoped logger
  
  // Handlers CANNOT:
  // - Modify other abilities
  // - Load other abilities
  // - Execute other abilities
  // - Access plugin internals
}
```

---

## 🛡️ Safety Summary

### Complete Safety Stack

| Layer | Mechanism | Purpose | Configuration |
|-------|-----------|---------|---------------|
| **1. Loop Prevention** | Execution depth tracking | Prevent ability-to-ability calls | `maxDepth: 1` |
| **2. Agent Detection** | Message source detection | Block agent self-questioning | `agentMessageBlocking: true` |
| **3. Pattern Detection** | Execution history analysis | Detect A→B→A→B loops | `patternDetection: true` |
| **4. Rate Limiting** | Per-ability rate limits | Prevent rapid-fire execution | `maxExecutionsPerMinute: 3` |
| **5. Pattern Matching** | Word boundaries + specificity | Prevent false positives | `addWordBoundaries: true` |
| **6. Permissions** | Tool/path allowlists | Prevent dangerous operations | Per-ability config |
| **7. Timeout** | Promise.race wrapper | Prevent infinite execution | `defaultTimeout: 30000` |
| **8. Sandboxing** | Read-only context | Prevent ability modification | Always enforced |

### Safety Guarantees

✅ **No Infinite Loops** - 4-layer loop detection catches all patterns  
✅ **No Agent Loops** - Agent self-questioning blocked during execution  
✅ **No False Positives** - Smart pattern matching with word boundaries  
✅ **No Dangerous Ops** - Permission system blocks unauthorized actions  
✅ **No Hangs** - Timeout enforcement prevents infinite execution  
✅ **No Tampering** - Sandboxing prevents ability modification  

### User Controls

```bash
# View current safety status
npx ability-control safety

# Output:
# Loop Detection: ✅ Enabled
# Agent Blocking: ✅ Enabled
# Rate Limiting: ✅ Enabled (3/min)
# Pattern Matching: ✅ Word boundaries enabled
# Blocked Sessions: 0
# Recent Blocks: None

# Unblock session (if false positive)
npx ability-control unblock

# Disable safety (NOT RECOMMENDED)
npx ability-control safety --disable-loop-detection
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

[DEBUG] Safety check: Permissions
  ✓ Tool 'write' allowed
  ✓ Path 'src/components/Button.tsx' allowed
  ✓ No denied paths matched

[DEBUG] ✅ All safety checks passed - executing ability
```

---

## 📦 Ability Lifecycle

### 1. **Creation**

```bash
# Interactive creation
npx ability-control add create-component

# Prompts:
# - Name: create-component
# - Description: Creates a new React component
# - Trigger pattern: (create|make) component (\w+)
# - Handler: Yes/No
# - Workflow: Yes/No
# - Permissions: Configure now/Later
```

**Generates:**
```
.opencode/ability-control/
├── abilities/
│   └── create-component.ability.yaml
├── handlers/
│   └── create-component.ts
└── schemas/
    └── create-component.ts
```

### 2. **Validation**

```bash
# Validate all abilities
npx ability-control validate

# Output:
# ✓ create-component.ability.yaml
#   ✓ YAML syntax valid
#   ✓ Schema valid
#   ✓ Handler exists: handlers/create-component.ts
#   ✓ Regex pattern compiles
#   ✓ Permissions valid
#
# ✗ broken-ability.ability.yaml
#   ✗ Handler not found: handlers/missing.ts
#   ✗ Invalid regex pattern: "(unclosed group"
```

### 3. **Testing**

```bash
# Test pattern matching
npx ability-control test "create component Button"

# Output:
# ✓ Matched: create-component (confidence: 0.95)
# Extracted params: { componentName: "Button" }
# Would execute: handlers/create-component.ts

# Dry-run handler execution
npx ability-control run create-component --dry-run --params '{"componentName":"Button"}'

# Output:
# ✓ Handler loaded
# ✓ Validation passed
# ✓ Permissions checked
# [DRY RUN] Would create:
#   - src/components/Button.tsx
#   - src/components/Button.test.tsx
```

### 4. **Execution**

```
User: "create component Button"
  ↓
Pattern Matcher: Detects create-component (0.95 confidence)
  ↓
Context Injector: Adds hints/tools/constraints to Claude's prompt
  ↓
Handler Executor: Runs handlers/create-component.ts
  ↓
Progress Tracker: Shows toast "Creating component Button..."
  ↓
Result: Files created, toast "✓ Component Button created"
```

### 5. **Monitoring**

```bash
# View execution logs
tail -f .tmp/ability-control/*.log

# View execution history
npx ability-control history

# Output:
# 2026-01-25 10:30:15 | create-component | success | 1.2s
# 2026-01-25 10:28:42 | commit-changes   | success | 0.8s
# 2026-01-25 10:25:10 | setup-feature    | failed  | 30.0s (timeout)
```

### 6. **Versioning**

```bash
# Bump version
npx ability-control version create-component --patch

# Output:
# create-component: 1.0.0 → 1.0.1

# Publish to registry
npx ability-control publish create-component

# Output:
# ✓ Published create-component@1.0.1 to registry
# Install with: npx ability-control install create-component
```

### 7. **Sharing**

```bash
# Install from registry
npx ability-control install @company/create-component

# Install from git
npx ability-control install git+https://github.com/company/abilities.git

# Install from npm
npm install @company/abilities
# Then reference in config:
# "abilityDirectories": ["node_modules/@company/abilities/dist"]
```

---

## 🔗 Integration with OpenCode Ecosystem

### Abilities ↔ Skills

**Abilities can reference skills for detailed instructions:**

```yaml
name: task-tracking
triggers:
  - pattern: "(track|manage|status) tasks?"

skill: task-management  # ← Load skill for Claude

context:
  hints:
    - User wants to track task progress
    - The task-management skill provides detailed CLI commands
```

**Execution Flow:**
```
1. User: "track tasks"
2. Ability detects pattern
3. Ability loads skill: task-management
4. Skill content injected into Claude's prompt
5. Claude sees skill instructions and uses task-cli.ts
```

**Benefits:**
- ✅ Abilities auto-detect intent (better UX)
- ✅ Skills provide detailed instructions (reusable)
- ✅ No duplication of logic

### Abilities ↔ Commands

**Abilities can execute commands:**

```yaml
name: commit-changes
triggers:
  - pattern: "(commit|save) (my |the |)changes"

command: /commit  # ← Execute existing command

context:
  hints:
    - User wants to commit changes
    - Will execute the /commit command workflow
```

**Execution Flow:**
```
1. User: "commit my changes"
2. Ability detects pattern
3. Ability executes command: /commit
4. Command workflow runs (lint, build, commit, push)
5. Result returned to user
```

### Abilities ↔ Task Management

**Abilities can create and track tasks:**

```yaml
name: setup-feature
triggers:
  - pattern: "setup feature (called |named |)(\w+)"

workflow:
  createTask: true  # ← Create task in .tmp/tasks/
  
  steps:
    - name: create-directory
      handler: handlers/create-dir.ts
      trackAs: subtask  # ← Track as subtask in task.json
```

**Execution Flow:**
```
1. User: "setup feature authentication"
2. Ability creates task: .tmp/tasks/authentication/task.json
3. Ability creates subtasks for each workflow step
4. User can track progress: npx task-cli status authentication
5. Ability updates subtask status as steps complete
```

---

## 📊 Long-Running Task Tracking

### Problem
User triggers ability that takes 5 minutes (e.g., "deploy to production"). They need to see progress.

### Solution: Progress Tracking API

```yaml
name: deploy-production
triggers:
  - pattern: "deploy to (prod|production)"

workflow:
  trackProgress: true  # ← Enable progress tracking
  
  steps:
    - name: run-tests
      handler: handlers/run-tests.ts
      estimatedDuration: 60000  # 1 minute
      
    - name: build-app
      handler: handlers/build.ts
      estimatedDuration: 120000  # 2 minutes
      
    - name: deploy
      handler: handlers/deploy.ts
      estimatedDuration: 180000  # 3 minutes
```

**Handler Implementation:**
```typescript
export async function execute(ctx: HandlerContext) {
  const { progress } = ctx
  
  // Update progress
  await progress.update({
    step: "run-tests",
    status: "in_progress",
    message: "Running test suite...",
    percentage: 0
  })
  
  // Run tests
  const testResult = await runTests()
  
  await progress.update({
    step: "run-tests",
    status: "completed",
    message: "✓ All tests passed",
    percentage: 33
  })
  
  // Continue with next steps...
}
```

**User Experience:**
```
User: "deploy to production"
  ↓
Toast: "⚡ Ability Activated: deploy-production"
  ↓
Toast: "Running test suite... (0%)"
  ↓
Toast: "✓ All tests passed (33%)"
  ↓
Toast: "Building application... (33%)"
  ↓
Toast: "✓ Build complete (66%)"
  ↓
Toast: "Deploying to production... (66%)"
  ↓
Toast: "✓ Deployment successful (100%)"
```

**Progress Storage:**
```
.tmp/ability-control/progress/
└── deploy-production-2026-01-25T10-30-15.json
```

```json
{
  "abilityName": "deploy-production",
  "startTime": "2026-01-25T10:30:15Z",
  "status": "in_progress",
  "steps": [
    {
      "name": "run-tests",
      "status": "completed",
      "startTime": "2026-01-25T10:30:15Z",
      "endTime": "2026-01-25T10:31:15Z",
      "duration": 60000,
      "message": "✓ All tests passed"
    },
    {
      "name": "build-app",
      "status": "in_progress",
      "startTime": "2026-01-25T10:31:15Z",
      "message": "Building application..."
    }
  ],
  "percentage": 33
}
```

**CLI Support:**
```bash
# View active abilities
npx ability-control active

# Output:
# deploy-production (33% - Building application...)
#   ✓ run-tests (60s)
#   ⏳ build-app (in progress)
#   ○ deploy (pending)

# View history
npx ability-control history deploy-production

# Output:
# 2026-01-25 10:30:15 | success | 5m 12s
# 2026-01-24 15:20:10 | failed  | 2m 30s (build failed)
```

---

## 🌐 Ability Registry

### Why Build a Registry from Day 1?

1. **Discoverability** - Users can find abilities created by others
2. **Versioning** - Track versions, dependencies, breaking changes
3. **Trust** - Verified abilities, security scanning
4. **Collaboration** - Share abilities across teams/projects
5. **Analytics** - Track usage, popular abilities

### Registry Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Ability Registry                         │
│                  registry.ability.dev                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Abilities  │  │   Versions   │  │   Analytics  │      │
│  │              │  │              │  │              │      │
│  │ - Metadata   │  │ - Changelog  │  │ - Downloads  │      │
│  │ - README     │  │ - Deps       │  │ - Stars      │      │
│  │ - Author     │  │ - Breaking   │  │ - Issues     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
         ▲                    ▲                    ▲
         │                    │                    │
    ┌────┴────┐          ┌────┴────┐          ┌────┴────┐
    │ Publish │          │ Install │          │ Search  │
    └─────────┘          └─────────┘          └─────────┘
```

### CLI Integration

```bash
# Search registry
npx ability-control search "react component"

# Output:
# @react/create-component (v2.1.0) - 1.2k downloads
#   Creates React components with TypeScript and tests
#
# @ui/component-generator (v1.5.0) - 850 downloads
#   Generate UI components from Figma designs

# Install from registry
npx ability-control install @react/create-component

# Output:
# ✓ Downloaded @react/create-component@2.1.0
# ✓ Installed to .opencode/ability-control/abilities/
# ✓ Added to config.json

# Publish to registry
npx ability-control publish create-component

# Prompts:
# - Scope: @mycompany or public?
# - Version: 1.0.0 (current) → 1.0.1 (patch)
# - Changelog: What changed?
# - License: MIT
# - Publish? (y/n)

# Output:
# ✓ Published @mycompany/create-component@1.0.1
# View at: https://registry.ability.dev/@mycompany/create-component
```

### Registry Features

**Phase 1 (MVP):**
- ✅ Publish abilities (YAML + handlers)
- ✅ Install abilities
- ✅ Search by name/description
- ✅ Version management
- ✅ Basic analytics (downloads)

**Phase 2:**
- ✅ Verified publishers (checkmark badge)
- ✅ Security scanning (detect malicious code)
- ✅ Dependency tracking
- ✅ Breaking change detection
- ✅ Automated testing (CI/CD)

**Phase 3:**
- ✅ Collections (curated ability sets)
- ✅ Ratings & reviews
- ✅ Usage examples
- ✅ Video tutorials
- ✅ Community contributions

---

## 🧪 Isolation & Testing

### Principle: Abilities Work in Isolation

**What This Means:**
- ✅ Ability can be tested without OpenCode running
- ✅ Ability doesn't depend on other abilities
- ✅ Ability has explicit dependencies (skills, handlers, schemas)
- ✅ Ability can be moved between projects

### Testing Strategy

#### 1. **Unit Tests (Handler Logic)**

```typescript
// handlers/create-component.test.ts
import { execute } from './create-component'

describe('create-component handler', () => {
  it('creates component file', async () => {
    const ctx = createMockContext({
      params: { componentName: 'Button' }
    })
    
    const result = await execute(ctx)
    
    expect(result.success).toBe(true)
    expect(ctx.client.tools.write).toHaveBeenCalledWith({
      filePath: 'src/components/Button.tsx',
      content: expect.stringContaining('export const Button')
    })
  })
  
  it('validates component name', async () => {
    const ctx = createMockContext({
      params: { componentName: 'invalid-name' }
    })
    
    await expect(execute(ctx)).rejects.toThrow('Invalid component name')
  })
})
```

#### 2. **Integration Tests (Full Ability)**

```typescript
// abilities/create-component.test.ts
import { loadAbility, executeAbility } from '@ability-control/testing'

describe('create-component ability', () => {
  it('detects trigger pattern', async () => {
    const ability = await loadAbility('create-component')
    const result = detectTrigger('create component Button', [ability])
    
    expect(result.matched).toBe(true)
    expect(result.confidence).toBeGreaterThan(0.9)
    expect(result.extractedParams).toEqual({ componentName: 'Button' })
  })
  
  it('executes successfully', async () => {
    const ability = await loadAbility('create-component')
    const result = await executeAbility(ability, {
      params: { componentName: 'Button' },
      dryRun: true
    })
    
    expect(result.success).toBe(true)
    expect(result.filesCreated).toContain('src/components/Button.tsx')
  })
})
```

#### 3. **Validation Tests (Schema)**

```bash
# Validate ability definition
npx ability-control validate create-component

# Run all tests
npx ability-control test create-component --all

# Output:
# ✓ YAML syntax valid
# ✓ Schema valid
# ✓ Handler exists
# ✓ Regex pattern compiles
# ✓ Unit tests passed (5/5)
# ✓ Integration tests passed (3/3)
```

---

## 📝 YAML Schema (Complete)

```yaml
# ============================================================================
# ABILITY DEFINITION
# ============================================================================

# Basic Metadata
name: create-component                    # Unique identifier (kebab-case)
version: 2.0.0                           # Semantic version
description: Creates a new React component with TypeScript and tests

# Deprecation (optional)
deprecated: false
deprecation_message: null
migrates_from:
  - version: 1.0.0
    changes:
      - "Handler signature changed"
      - "Added validation schema"

# ============================================================================
# TRIGGERS - Pattern Matching
# ============================================================================

triggers:
  - pattern: "(create|make|add) (a |an |)component (called |named |)?(\w+)"
    confidence: 0.9                      # 0.0 - 1.0 (default: 0.8)
    examples:
      - "create component Button"
      - "make a component called Header"
      - "add component Footer"

# ============================================================================
# INSTRUCTIONS - Context Injection (Original Vision)
# ============================================================================

instructions: |
  Create React components with create-component.
  
  Use when: User asks to create a component
  Requires: componentName
  Returns: Component file path, test file path, next steps
  
  Features:
  - TypeScript support
  - Automatic test file generation
  - PropTypes or TypeScript interfaces
  - Follows project naming conventions

# ============================================================================
# INPUTS - Validated Schema (Original Vision)
# ============================================================================

inputs:
  componentName: { type: string, required: true, min: 2, max: 50 }
  typescript: { type: boolean, default: true }
  withTests: { type: boolean, default: true }
  componentType: { type: string, enum: [functional, class], default: "functional" }

# ============================================================================
# OUTPUTS - Return Schema (Original Vision)
# ============================================================================

outputs:
  componentPath: { type: string, required: true }
  testPath: { type: string, required: false }
  typesPath: { type: string, required: false }
  nextSteps: { type: array, items: { type: string } }

# ============================================================================
# CONTEXT INJECTION - What Claude Sees
# ============================================================================

context:
  # Always loaded
  always:
    files: [context/react-basics.md]
    hints:
      - Creating a new React component with TypeScript
      - Will generate component file and test file
      - Follows project naming conventions
  
  # Conditionally loaded based on inputs (Original Vision)
  conditional:
    - when: inputs.typescript === true
      files: [context/typescript-guide.md]
      hints:
        - Use TypeScript for type safety
        - Define proper prop types
      tools:
        - name: write
          description: Write TypeScript files
    
    - when: inputs.componentType === "class"
      hints:
        - Use class component syntax
        - Include lifecycle methods
        - Add proper state typing
    
    - when: inputs.withTests === true
      files: [context/testing-guide.md]
      hints:
        - Generate test file with basic tests
        - Use React Testing Library
  
  tools:
    - name: write
      description: Write component files
    - name: read
      description: Read existing components for reference
  
  constraints:
    - Follow project naming conventions (PascalCase)
    - Include PropTypes or TypeScript interfaces
    - Add basic tests if withTests is true

# ============================================================================
# INTEGRATION - Reference Existing Features
# ============================================================================

# Reference OpenCode skill (optional)
skill: react-components                  # Loads .opencode/skill/react-components/

# Execute OpenCode command (optional)
command: null                            # Or: /create-component

# ============================================================================
# HANDLER EXECUTION - Custom Logic
# ============================================================================

handler:
  file: handlers/create-component.ts     # Relative to ability directory
  function: execute                      # Export name
  params:
    componentName: $4                    # Regex capture group
  timeout: 30000                         # Milliseconds (default: 30000)

# ============================================================================
# VALIDATION - Input Checking
# ============================================================================

validation:
  schema: schemas/create-component.ts    # Zod schema file
  strict: true                           # Fail on validation error

# ============================================================================
# WORKFLOW - Multi-Step Orchestration
# ============================================================================

workflow:
  trackProgress: true                    # Show progress to user
  createTask: false                      # Create task in .tmp/tasks/
  
  steps:
    - name: create-component-file
      handler: handlers/create-file.ts
      params:
        path: src/components/$componentName.tsx
        template: templates/component.tsx
      estimatedDuration: 5000
      
    - name: create-test-file
      handler: handlers/create-file.ts
      depends_on: [create-component-file]
      params:
        path: src/components/$componentName.test.tsx
        template: templates/component.test.tsx
      estimatedDuration: 5000
      
    - name: update-index
      handler: handlers/update-index.ts
      depends_on: [create-component-file]
      params:
        indexPath: src/components/index.ts
        exportName: $componentName
      estimatedDuration: 2000

# ============================================================================
# GUIDANCE - Multi-Turn Workflow (Original Vision)
# ============================================================================

guidance:
  on_success: |
    Component {{inputs.componentName}} created successfully!
    
    Files created:
    - {{outputs.componentPath}}
    - {{outputs.testPath}}
    
    Suggested next abilities:
    - add-styles: Add CSS/styled-components
    - add-storybook: Create Storybook story
    - update-exports: Update barrel exports
    
    Ask user: "Would you like me to add styles or create a Storybook story?"
  
  on_failure: |
    Component creation failed.
    
    Common issues:
    - Component name already exists
    - Invalid component name (must be PascalCase)
    - Missing TypeScript configuration
    
    Suggested abilities:
    - check-component: Check if component exists
    - validate-name: Validate component name
    - setup-typescript: Configure TypeScript

# ============================================================================
# PERMISSIONS - Safety Boundaries
# ============================================================================

permissions:
  allowedTools:
    - write
    - read
    - glob
  
  allowedPaths:
    - src/components/**
    - src/types/**
  
  deniedPaths:
    - node_modules/**
    - .git/**
  
  requireConfirmation: false             # Ask user before executing

# ============================================================================
# METADATA - Registry & Sharing
# ============================================================================

author: Darren Hinde
license: MIT
repository: https://github.com/company/abilities
tags:
  - react
  - component
  - typescript
  - generator

# Dependencies (other abilities required)
dependencies:
  abilities: []
  skills: [react-components]
  npm: ["@types/react@^18.0.0"]
```

---

## 🎯 Implementation Roadmap

### Phase 1: Foundation (Current - ✅ Complete)
- [x] Pattern detection
- [x] Context injection
- [x] Configuration system
- [x] CLI setup wizard
- [x] Basic logging

### Phase 2: Handler Execution (Next - 4 weeks)
- [ ] Handler context API
- [ ] Parameter extraction
- [ ] Timeout enforcement
- [ ] Permission validation
- [ ] Error handling
- [ ] Progress tracking API
- [ ] CLI: `test`, `run`, `validate`
- [ ] Loop prevention (4 layers)
- [ ] Pattern matching improvements

### Phase 2b: Original Vision Features (3 weeks)
- [ ] Conditional context loading (`context.conditional`)
- [ ] Input schemas (`inputs`)
- [ ] Output schemas (`outputs`)
- [ ] Multi-turn guidance (`guidance.on_success`, `guidance.on_failure`)
- [ ] Instructions field (`instructions`)
- [ ] Agent-specific abilities (agent scoping)

### Phase 3: Workflow Orchestration (6 weeks)
- [ ] Workflow schema
- [ ] Dependency resolution
- [ ] Sequential execution
- [ ] Parallel execution
- [ ] Task integration (.tmp/tasks/)
- [ ] Rollback on failure

### Phase 4: Registry (4 weeks)
- [ ] Registry API
- [ ] Publish command
- [ ] Install command
- [ ] Search command
- [ ] Version management
- [ ] Security scanning

### Phase 5: Developer Experience (3 weeks)
- [ ] CLI: `add`, `list`, `enable`, `disable`
- [ ] Debug mode
- [ ] Testing framework
- [ ] Documentation generator
- [ ] Migration tools

### Phase 6: Advanced Features (8 weeks)
- [ ] Skill integration
- [ ] Command integration
- [ ] Conflict resolution
- [ ] Ability collections
- [ ] Community contributions

---

## 🚨 Open Questions & Decisions Needed

### 1. Registry Hosting
- **Option A:** Self-hosted (registry.ability.dev)
- **Option B:** Use npm registry (publish as npm packages)
- **Option C:** GitHub Packages
- **Decision:** Start with npm registry, add custom registry later

### 2. Handler Language Support
- **Option A:** TypeScript only
- **Option B:** TypeScript + JavaScript
- **Option C:** TypeScript + JavaScript + Python
- **Decision:** TypeScript only (type safety, better DX)

### 3. Workflow Engine
- **Option A:** Custom workflow engine
- **Option B:** Use existing (Temporal, Inngest)
- **Option C:** Simple sequential execution
- **Decision:** Start with C, evaluate A/B later

### 4. Validation Strategy
- **Option A:** Zod schemas (TypeScript)
- **Option B:** JSON Schema
- **Option C:** Custom validation DSL
- **Decision:** Zod (type-safe, great DX)

### 5. Progress Tracking
- **Option A:** Toast notifications only
- **Option B:** Toast + log files
- **Option C:** Toast + log files + UI panel
- **Decision:** B for now, C in future

---

## 📚 Next Steps

1. **Review this design document** ✅
2. **Create detailed specs for Phase 2** (Handler Execution)
3. **Build prototype** (simple handler execution)
4. **Test with real abilities** (create-component, commit-changes)
5. **Iterate based on feedback**
6. **Document learnings**
7. **Plan Phase 3** (Workflows)

---

**Document Status:** Living document - will evolve as we build and learn  
**Feedback:** Open an issue or PR to suggest changes  
**Questions:** Discuss in GitHub Discussions

---

**Ability Control** - Flexible, safe, and powerful orchestration for AI agents.
