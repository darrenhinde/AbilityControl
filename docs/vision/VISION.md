# Ability Control - Original Vision & Evolution

**Version:** 1.0.0  
**Last Updated:** 2026-01-25  
**Original Issue:** [OpenAgentsControl #33](https://github.com/darrenhinde/OpenAgentsControl/issues/33)

---

## 🎯 The Original Vision

### The Problem

**Before Abilities:**
```
User: "create a video about cooking"
  ↓
Claude: "Let me check available skills..."
  ↓
Claude: [calls mcp_skill video-creation]
  ↓
Claude: "Now let me read the instructions..."
  ↓
Claude: "Now let me execute..."
  ↓
Result: Slow, manual, token-heavy
```

**With Abilities:**
```
User: "create a video about cooking"
  ↓
[System auto-detects intent and injects video-creation context]
  ↓
Claude: [Sees instructions immediately] "I'll create a video..."
  ↓
Result: Fast, automatic, efficient
```

### Core Insight

> **"Abilities are isolated, self-contained instances that automatically detect user intent and inject focused context into Claude's system prompt, preventing context drift and enabling deterministic, workflow-driven execution."**

**Formula:**
```
Ability = Intent Detection (Regex + LLM) + Context Injection (System Prompt) + Execution (TypeScript Handler)
```

**Key Principles:**
1. **Isolated Instances** - Each ability runs in its own session with dedicated context
2. **System Prompt Injection** - Context injected into Claude's system prompt, not user messages
3. **Automatic Detection** - No manual invocation required (unlike skills)
4. **Drift Prevention** - Workflow enforcement keeps Claude focused on the task
5. **Lifecycle Management** - Abilities activate, execute, and deactivate cleanly

---

## 🧩 The Three Pillars

### 1. **Automatic Intent Detection**

**Problem:** Claude has to manually invoke skills with `mcp_skill` tool.

**Solution:** Two-stage detection with regex filtering + LLM validation.

```yaml
name: video-creation
triggers:
  - pattern: "create (a |an |)video about (\w+)"
    examples:
      - "create a video about cooking"
      - "create video about travel"
```

**How It Works:**
```
Stage 1: Regex Filter (Fast)
  User: "I want to bake cookies"
  Regex: "(cookie|bake|baking)" → Matches ✅
  Candidates: [cookie-helper]

Stage 2: LLM Validation (Smart)
  LLM checks: "Does user want baking help?"
  Context: Full sentence, negation detection, semantic understanding
  Result: Yes (confidence: 0.95) ✅
  
  Example negation:
  User: "I don't want to bake cookies"
  LLM: No (confidence: 0.1) ❌ - Blocked!
```

**Result:**
- ✅ No manual tool calls needed
- ✅ Claude doesn't need to remember which skills exist
- ✅ Faster response time
- ✅ **NEW: Smarter detection with context awareness**
- ✅ **NEW: Prevents false positives (negation, wrong context)**
- ✅ **NEW: LLM can suggest better abilities**

### 2. **Context Injection (System Prompt)**

**Problem:** Claude has to load context manually, wasting tokens and time.

**Solution:** Inject ability context into Claude's **system prompt** (not user messages).

```yaml
name: video-creation
instructions: |
  Create videos with video-creation.
  
  Use when: User asks for video content
  Requires: topic, duration, platform
  Returns: Video path, script path, next steps
```

**How It Works (System Prompt Injection):**
```
1. User sends message: "create a video about cooking"

2. chat.message hook (BEFORE Claude sees it):
   - Pattern matcher detects: video-creation
   - Store ability in session state
   - Show toast: "⚡ Ability Activated: video-creation"

3. experimental.chat.system.transform hook:
   - Inject ability context into system prompt
   - Claude receives MODIFIED system prompt with ability context
   - User message remains UNCHANGED

4. Claude sees system prompt:
   
   [Original system prompt...]
   
   # ⚡ Active Ability: video-creation
   
   ## Context Hints:
   - User wants to create a video
   - Focus on video creation workflow
   - Do NOT add unrelated features
   
   ## Available Tools:
   - write: Create video files
   - bash: Run ffmpeg commands
   
   ## Constraints:
   - Only create video-related files
   - Ask before adding extra features
   - Stay focused on the video creation task

5. Claude responds using injected context (no manual skill loading)
```

**Why System Prompt (Not Message Injection)?**
- ✅ User message unchanged (cleaner)
- ✅ Context not visible in chat history
- ✅ Can be updated/removed per turn
- ✅ Cleaner separation of concerns
- ✅ Better drift prevention

**Result:**
- ✅ Context is always available (no manual loading)
- ✅ Saves tokens (no repeated skill lookups)
- ✅ Faster (context pre-loaded)
- ✅ **NEW: Cleaner architecture (system prompt injection)**
- ✅ **NEW: Better drift prevention (focused context)**

### 3. **Validated Inputs & Deterministic Execution**

**Problem:** Claude might pass invalid inputs to handlers, causing errors.

**Solution:** Schema validation before execution.

```yaml
inputs:
  topic: { type: string, required: true }
  duration: { type: integer, min: 60, max: 3600, default: 600 }
  platform: { type: string, enum: [youtube, tiktok] }

handler: ./handlers/video-creation.ts
```

**Validation Flow:**
```typescript
// 1. Extract from regex
Pattern: "create (a |an |)video about (\w+)"
User: "create a video about cooking"
Extracted: { topic: "cooking" }

// 2. Validate with Zod
const schema = z.object({
  topic: z.string().min(1),
  duration: z.number().int().min(60).max(3600).default(600),
  platform: z.enum(['youtube', 'tiktok'])
})

const validated = schema.parse(extracted) // ✅ or ❌ throws error

// 3. Execute handler with validated inputs
await handler.execute({ inputs: validated })
```

**Result:**
- ✅ Errors caught early (before execution)
- ✅ Predictable, repeatable results
- ✅ Type-safe execution

---

## 🔄 Ability Instances & Lifecycle (NEW - 2026-02-01)

### What Are Ability Instances?

**Key Concept:** Each ability activation creates an **isolated instance** with its own session state, context, and lifecycle.

```typescript
interface AbilityInstance {
  id: string                    // Unique instance ID
  ability: Ability              // Ability definition
  sessionId: string             // OpenCode session ID
  activatedAt: number           // Timestamp
  expiresAt: number             // Auto-deactivate after timeout
  status: 'active' | 'completed' | 'cancelled' | 'failed'
  context: {
    userMessage: string         // Original user message
    extractedParams: Record<string, any>
    llmReasoning?: string       // Why this ability was chosen
  }
  workflow?: {
    currentStep: number
    totalSteps: number
    completedSteps: string[]
    failedSteps: string[]
  }
}
```

### Lifecycle Management

```
┌─────────────────────────────────────────────────────────────┐
│                    ABILITY LIFECYCLE                        │
└─────────────────────────────────────────────────────────────┘

1. DETECTION
   User: "create a video about cooking"
   ↓
   Pattern matcher detects: video-creation
   ↓
   LLM validates: Yes (confidence: 0.95)

2. ACTIVATION
   Create ability instance
   ↓
   Store in session state
   ↓
   Show toast: "⚡ Ability Activated"
   ↓
   Status: 'active'

3. EXECUTION
   Inject context into system prompt
   ↓
   Claude executes with focused context
   ↓
   If workflow: Execute steps sequentially
   ↓
   Track progress, prevent drift

4. COMPLETION
   Workflow completes successfully
   ↓
   Status: 'completed'
   ↓
   Remove from session state
   ↓
   Show toast: "✅ Ability Completed"

5. CLEANUP
   Clear ability context from system prompt
   ↓
   Allow new abilities to activate
   ↓
   Log execution metrics
```

### Isolation & Safety

**Each ability instance is isolated:**

1. **Context Isolation**
   ```typescript
   // Ability A cannot access Ability B's context
   const instanceA = {
     ability: 'create-component',
     context: { componentName: 'Button' }
   }
   
   const instanceB = {
     ability: 'deploy-production',
     context: { environment: 'prod' }
   }
   
   // These run in separate instances (no cross-contamination)
   ```

2. **Execution Isolation**
   ```typescript
   // Abilities cannot call other abilities
   // Max execution depth: 1 (enforced)
   
   if (executionDepth > 1) {
     throw new Error('Ability-to-ability calls not allowed')
   }
   ```

3. **Session Isolation**
   ```typescript
   // Each session has its own ability instances
   const session1Abilities = abilityManager.getInstances('session-1')
   const session2Abilities = abilityManager.getInstances('session-2')
   
   // session1 and session2 are completely isolated
   ```

### Why Instances Matter

**1. Prevents Context Drift**
```
Without instances:
  User: "create component Button"
  Claude: "Creating Button..."
  Claude: "Also adding authentication..." ❌ DRIFT!
  Claude: "And deploying to prod..." ❌ DRIFT!

With instances:
  User: "create component Button"
  Instance: { ability: 'create-component', status: 'active' }
  System Prompt: "Focus ONLY on component creation"
  Claude: "Creating Button..." ✅
  Claude: "Component created. What's next?" ✅
  Instance: { status: 'completed' }
```

**2. Enables Workflow Enforcement**
```typescript
// Workflow instance tracks progress
const instance = {
  ability: 'deploy-production',
  workflow: {
    currentStep: 1,
    totalSteps: 3,
    completedSteps: ['run-tests'],
    failedSteps: []
  }
}

// System prompt includes workflow state
System Prompt: `
⚠️ WORKFLOW IN PROGRESS: deploy-production
Current Step: build-app (2/3)
Completed: run-tests ✅
Remaining: deploy

IMPORTANT: Complete current step before proceeding.
Do NOT start new tasks or deviate from workflow.
`
```

**3. Allows Concurrent Abilities (Future)**
```typescript
// Multiple abilities can be active (different sessions)
const instances = [
  { sessionId: 'session-1', ability: 'create-component', status: 'active' },
  { sessionId: 'session-2', ability: 'deploy-production', status: 'active' }
]

// Each session is isolated (no interference)
```

### Instance Storage

```typescript
// In-memory storage (per plugin instance)
class AbilityInstanceManager {
  private instances: Map<string, AbilityInstance[]> = new Map()
  
  // Create new instance
  activate(sessionId: string, ability: Ability): AbilityInstance {
    const instance: AbilityInstance = {
      id: generateId(),
      ability,
      sessionId,
      activatedAt: Date.now(),
      expiresAt: Date.now() + (ability.timeout || 300000),
      status: 'active',
      context: { /* ... */ }
    }
    
    this.instances.get(sessionId)?.push(instance)
    return instance
  }
  
  // Get active instance for session
  getActive(sessionId: string): AbilityInstance | null {
    const sessionInstances = this.instances.get(sessionId) || []
    return sessionInstances.find(i => i.status === 'active') || null
  }
  
  // Complete instance
  complete(instanceId: string) {
    const instance = this.findInstance(instanceId)
    if (instance) {
      instance.status = 'completed'
      instance.expiresAt = Date.now() // Expire immediately
    }
  }
  
  // Cleanup expired instances
  cleanup() {
    const now = Date.now()
    for (const [sessionId, instances] of this.instances) {
      this.instances.set(
        sessionId,
        instances.filter(i => i.expiresAt > now)
      )
    }
  }
}
```

### Benefits

1. **Cleaner Architecture**
   - Each ability is self-contained
   - No global state pollution
   - Easy to debug and test

2. **Better Safety**
   - Isolated execution (no cross-contamination)
   - Timeout enforcement (auto-cleanup)
   - Drift prevention (focused context)

3. **Improved UX**
   - Clear lifecycle (activate → execute → complete)
   - Progress tracking (workflow state)
   - Transparent (user sees what's happening)

4. **Scalability**
   - Multiple abilities per session (future)
   - Concurrent execution (different sessions)
   - Easy to add new abilities

---

## 🧠 LLM-Based Intent Validation (NEW - 2026-02-01)

### The Problem with Regex-Only Detection

**Regex is fast but dumb:**
```
Pattern: "(cookie|bake|baking)"

User: "I want to bake cookies" → ✅ Match (correct)
User: "I don't want to bake cookies" → ✅ Match (WRONG - negation!)
User: "How do I store cookies in the browser?" → ✅ Match (WRONG - different context!)
```

**Result:** False positives, wrong abilities activated, poor UX.

### The Solution: Two-Stage Detection

```
┌─────────────────────────────────────────────────────────────┐
│                    STAGE 1: REGEX FILTER                    │
│  Fast pattern matching to find candidate abilities          │
│  Returns: 0-N potential matches                             │
│  Speed: ~1-5ms                                              │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                  STAGE 2: LLM VALIDATION                    │
│  Smart intent verification with context awareness           │
│  Returns: Best match with confidence + reasoning            │
│  Speed: ~100-300ms                                          │
└─────────────────────────────────────────────────────────────┘
```

### How It Works

**Example 1: Baking Cookies (Correct Match)**
```
User: "I want to bake cookies"

Stage 1 (Regex):
  Pattern: "(cookie|bake|baking)"
  Result: ✅ Match
  Candidates: [cookie-helper]

Stage 2 (LLM):
  Prompt: "Does user want baking help?"
  Context: Full sentence analysis
  Result: {
    isMatch: true,
    confidence: 0.95,
    reasoning: "User clearly wants baking help",
    suggestedAbility: null
  }

Final: ✅ Activate cookie-helper ability
```

**Example 2: Negation (Prevented False Positive)**
```
User: "I don't want to bake cookies"

Stage 1 (Regex):
  Pattern: "(cookie|bake|baking)"
  Result: ✅ Match (regex doesn't understand negation)
  Candidates: [cookie-helper]

Stage 2 (LLM):
  Prompt: "Does user want baking help?"
  Context: Full sentence analysis
  Result: {
    isMatch: false,
    confidence: 0.1,
    reasoning: "User is negating baking intent",
    suggestedAbility: null
  }

Final: ❌ Block cookie-helper (false positive prevented!)
```

**Example 3: Wrong Context (Suggested Better Ability)**
```
User: "How do I store cookies in the browser?"

Stage 1 (Regex):
  Pattern: "(cookie|bake|baking)"
  Result: ✅ Match
  Candidates: [cookie-helper]

Stage 2 (LLM):
  Prompt: "Does user want baking help?"
  Context: Full sentence analysis
  Result: {
    isMatch: false,
    confidence: 0.05,
    reasoning: "User wants browser cookie storage, not baking",
    suggestedAbility: "web-storage-helper"
  }

Final: ✅ Activate web-storage-helper (better match!)
```

### Ability Search/Discovery

**Problem:** Claude doesn't know what abilities exist.

**Solution:** LLM-powered ability search.

```typescript
// Claude can search for abilities dynamically
const results = await searchAbilities(
  "I need to deploy my app to production",
  allAbilities
)

// LLM returns:
[
  {
    ability: "deploy-production",
    relevance: 0.95,
    reasoning: "Exact match for production deployment"
  },
  {
    ability: "deploy-staging",
    relevance: 0.6,
    reasoning: "Related but user specified production"
  },
  {
    ability: "run-tests",
    relevance: 0.4,
    reasoning: "Often done before deployment"
  }
]
```

**Benefits:**
- ✅ Claude discovers abilities without manual invocation
- ✅ LLM understands intent, not just keywords
- ✅ Suggests related abilities
- ✅ Works with natural language queries

### Configuration

```json
{
  "llmValidation": {
    "enabled": true,
    "threshold": 0.7,
    "model": "claude-3-haiku-20240307",
    "maxCandidates": 3,
    "timeout": 5000,
    "fallbackToRegex": true
  },
  
  "abilitySearch": {
    "enabled": true,
    "topK": 3
  }
}
```

### Performance & Cost

**Latency:**
- Regex filter: ~1-5ms (fast)
- LLM validation: ~100-300ms (acceptable)
- Total: ~105-305ms (still fast enough)

**Cost:**
- Claude Haiku: ~$0.00025 per validation
- 100 validations/day: ~$0.025/day (~$0.75/month)
- **Negligible cost for massive UX improvement**

**Optimization:**
- Cache LLM validations (same message + ability = same result)
- Skip LLM for high-confidence regex matches (>0.9)
- Validate only top 3 candidates (not all)

### Benefits

1. **Smarter Detection**
   - Understands context ("I want to bake" vs "I don't want to bake")
   - Handles negation, sarcasm, ambiguity
   - Suggests better abilities if available

2. **Ability Discovery**
   - Claude can search abilities dynamically
   - No need to remember all abilities
   - LLM finds best match based on intent

3. **Better UX**
   - Fewer false positives
   - More accurate ability activation
   - Claude can explain why an ability was chosen

4. **Extensible**
   - Easy to add new abilities (LLM learns from examples)
   - No complex regex engineering
   - Natural language patterns work better

---

## 🔑 Key Features from Original Vision

### 1. Conditional Context Loading

**Problem:** Loading all context files wastes tokens.

**Solution:** Load context only when conditions are met.

```yaml
name: video-creation

context:
  always:
    - video-basics.md  # Always loaded (5KB)
  
  conditional:
    - when: inputs.platform === "youtube"
      files: [context/youtube-specs.md]  # Only if YouTube (20KB)
      hints:
        - Optimize for YouTube algorithm
        - Use 16:9 aspect ratio
    
    - when: inputs.platform === "tiktok"
      files: [context/tiktok-specs.md]  # Only if TikTok (20KB)
      hints:
        - Optimize for TikTok algorithm
        - Use 9:16 aspect ratio
```

**Result:**
- ✅ YouTube video: 25KB context (5KB + 20KB)
- ✅ TikTok video: 25KB context (5KB + 20KB)
- ❌ Without conditional: 45KB context (5KB + 20KB + 20KB)
- **44% token reduction!**

### 2. Agent-Specific Abilities

**Problem:** Not all agents need all abilities.

**Solution:** Scope abilities per agent.

```yaml
# .opencode/agents/content-creator.md
---
abilities:
  enabled:
    - video-creation
    - blog-writing
    - thumbnail-generator
  disabled:
    - code-generation
    - database-migration
---

# Agent instructions...
```

**Result:**
- ✅ Content creator only sees content abilities
- ✅ Code agent only sees code abilities
- ✅ Cleaner context, less confusion

### 3. Output Schemas

**Problem:** Handlers return unstructured data.

**Solution:** Define expected outputs.

```yaml
name: video-creation

outputs:
  videoPath: { type: string, required: true }
  scriptPath: { type: string, required: true }
  thumbnailPath: { type: string, required: false }
  duration: { type: integer, required: true }
  nextSteps: { type: array, items: { type: string } }
```

**Handler Implementation:**
```typescript
export async function execute(ctx: HandlerContext): Promise<VideoCreationOutput> {
  // ... create video ...
  
  return {
    videoPath: "/path/to/video.mp4",
    scriptPath: "/path/to/script.txt",
    duration: 600,
    nextSteps: [
      "Upload video with upload-video ability",
      "Generate thumbnail with thumbnail-generator ability"
    ]
  }
}
```

**Result:**
- ✅ Type-safe return values
- ✅ Validated outputs
- ✅ Clear expectations

### 4. Multi-Turn Workflow Guidance

**Problem:** After ability executes, Claude doesn't know what to do next.

**Solution:** Provide guidance for next steps.

```yaml
name: video-creation

guidance:
  on_success: |
    Video created successfully!
    
    Suggested next abilities:
    - upload-video: Upload to platform
    - thumbnail-generator: Create custom thumbnail
    - analytics-tracker: Track video performance
    
    Ask user: "Would you like me to upload the video now?"
  
  on_failure: |
    Video creation failed.
    
    Common issues:
    - Check inputs are valid (topic, duration, platform)
    - Ensure platform credentials configured
    - Verify ffmpeg is installed
    
    Suggested abilities:
    - check-dependencies: Verify system requirements
    - configure-platform: Set up platform credentials
```

**Result:**
- ✅ Claude knows what to do next
- ✅ Multi-turn workflows feel natural
- ✅ Better user experience

---

## 🆚 Abilities vs Skills vs Commands

### Comparison Table

| Feature | Skills | Commands | Abilities |
|---------|--------|----------|-----------|
| **Invocation** | Manual (`mcp_skill`) | Manual (`/command`) | Automatic (pattern + LLM) |
| **Context** | Loaded on demand | Loaded on demand | Injected into system prompt |
| **Inputs** | Freeform | Freeform | Validated schema |
| **Execution** | Instructions only | Workflow steps | Instructions + Handler + Workflow |
| **Multi-turn** | No guidance | No guidance | Workflow orchestration |
| **Visibility** | Hidden until called | Hidden until called | Always visible (if enabled) |
| **Lifecycle** | None | None | Activate → Execute → Complete |
| **Isolation** | None | None | Isolated instances per session |
| **Drift Prevention** | None | None | Workflow enforcement + focused context |
| **When to use** | Detailed instructions | Complex workflows | Intent detection + orchestration |

### The Orchestration Layer

**Key Insight:** Abilities are the **orchestration layer** that ties everything together.

```yaml
name: task-tracking
triggers:
  - pattern: "(track|manage|status) tasks?"

# Reference skill for detailed instructions
skill: task-management

# Reference command for execution
command: null  # Or: /task-status

context:
  hints:
    - User wants to track task progress
    - The task-management skill provides detailed CLI commands
    - Use task-cli.ts to check status
```

**Flow:**
```
1. User: "track tasks"
2. Ability detects pattern
3. Ability loads skill: task-management
4. Skill content injected into Claude's prompt
5. Claude sees skill instructions and uses task-cli.ts
```

**Result:**
- ✅ Abilities auto-detect when to use a skill
- ✅ Skills provide detailed instructions
- ✅ Commands execute complex workflows
- ✅ Everything works together seamlessly

---

## 📊 Original Vision vs Current Design

### What the Original Vision Provided

1. ✅ **Auto-detection** - Pattern matching for automatic intent detection
2. ✅ **Context injection** - Instructions in system prompt (not manual tool calls)
3. ✅ **Validated inputs** - Schema validation before execution
4. ✅ **Conditional context** - Load context only when needed (optimization)
5. ✅ **Multi-turn guidance** - `on_success` hints for next steps
6. ✅ **Agent scoping** - Different abilities for different agents
7. ✅ **Output schemas** - Define expected return values

### What Current DESIGN.md Added (Enhancements)

1. ✅ **Comprehensive safety** - 8-layer safety stack
   - Loop prevention (4 layers)
   - Pattern matching improvements (word boundaries, specificity)
   - Permission boundaries
   - Timeout enforcement
   - Sandboxed execution

2. ✅ **Workflow orchestration** - Multi-step execution with dependencies
   - Sequential steps
   - Parallel steps
   - Dependency resolution
   - Error handling & rollback

3. ✅ **Progress tracking** - Long-running task visibility
   - Toast notifications
   - Percentage-based progress
   - Step-based progress
   - CLI: `npx ability-control active`

4. ✅ **Registry support** - Publish/install/share abilities
   - `npx ability-control publish`
   - `npx ability-control install`
   - `npx ability-control search`
   - Versioning, security scanning

5. ✅ **Conflict resolution** - Handle multiple pattern matches
   - Confidence threshold
   - Specificity scoring
   - User choice prompts

6. ✅ **Developer experience** - CLI tools for creation, testing, debugging
   - `npx ability-control add`
   - `npx ability-control test`
   - `npx ability-control validate`
   - Debug mode

7. ✅ **LLM-based intent validation** - Smart detection with context awareness
   - Two-stage detection (regex filter + LLM validation)
   - Semantic understanding (negation, context, intent)
   - Ability search/discovery (LLM finds best match)
   - False positive prevention
   - Suggested ability recommendations

### What Should Be Added to DESIGN.md (From Original Vision)

1. ⏳ **Conditional context loading** - Load files based on input values
2. ⏳ **Agent-specific abilities** - Scope abilities per agent
3. ⏳ **Output schemas** - Define what handlers return
4. ⏳ **Multi-turn guidance** - `on_success`, `on_failure` hints

### What's New (2026-02-01 Update)

1. ✅ **LLM-based intent validation** - Revolutionary detection system
   - Two-stage detection (regex + LLM)
   - Context-aware validation
   - Negation detection
   - Semantic understanding
   - Ability search/discovery
   - False positive prevention

---

## 🎨 Complete YAML Schema (Original Vision + Enhancements)

```yaml
# ============================================================================
# BASIC METADATA
# ============================================================================

name: video-creation
version: 2.0.0
description: Creates videos with validated inputs and platform-specific optimization

# ============================================================================
# TRIGGERS - Pattern Matching
# ============================================================================

triggers:
  - pattern: "create (a |an |)video about (\w+)"
    confidence: 0.9
    examples:
      - "create a video about cooking"
      - "create video about travel"
    
    # Enhanced pattern matching (from DESIGN.md)
    exclude: ["file", "directory"]
    requires: ["video"]
    boostIf: ["youtube", "tiktok"]
    penalizeIf: ["document", "text"]

# ============================================================================
# INSTRUCTIONS - Context Injection (Original Vision)
# ============================================================================

instructions: |
  Create videos with video-creation.
  
  Use when: User asks for video content
  Requires: topic, duration, platform
  Returns: Video path, script path, next steps
  
  Platform support:
  - YouTube: 16:9 aspect ratio, up to 60 minutes
  - TikTok: 9:16 aspect ratio, up to 10 minutes

# ============================================================================
# INPUTS - Validated Schema (Original Vision)
# ============================================================================

inputs:
  topic: { type: string, required: true, min: 3, max: 100 }
  duration: { type: integer, min: 60, max: 3600, default: 600 }
  platform: { type: string, enum: [youtube, tiktok], required: true }
  quality: { type: string, enum: [720p, 1080p, 4k], default: "1080p" }

# ============================================================================
# OUTPUTS - Return Schema (Original Vision)
# ============================================================================

outputs:
  videoPath: { type: string, required: true }
  scriptPath: { type: string, required: true }
  thumbnailPath: { type: string, required: false }
  duration: { type: integer, required: true }
  platform: { type: string, required: true }
  nextSteps: { type: array, items: { type: string } }

# ============================================================================
# CONTEXT - Conditional Loading (Original Vision)
# ============================================================================

context:
  # Always loaded
  always:
    files: [context/video-basics.md]
    hints:
      - Creating a video with validated inputs
      - Platform-specific optimization applied
  
  # Conditionally loaded based on inputs
  conditional:
    - when: inputs.platform === "youtube"
      files: [context/youtube-specs.md]
      hints:
        - Optimize for YouTube algorithm
        - Use 16:9 aspect ratio
        - Add chapters for videos >10 minutes
      tools:
        - name: youtube-api
          description: Upload to YouTube
    
    - when: inputs.platform === "tiktok"
      files: [context/tiktok-specs.md]
      hints:
        - Optimize for TikTok algorithm
        - Use 9:16 aspect ratio
        - Keep under 3 minutes for best engagement
      tools:
        - name: tiktok-api
          description: Upload to TikTok
    
    - when: inputs.quality === "4k"
      hints:
        - 4K rendering requires more time and resources
        - Estimated render time: 10-15 minutes

# ============================================================================
# INTEGRATION - Reference Skills/Commands (DESIGN.md)
# ============================================================================

skill: video-production  # Load skill for detailed instructions
command: null            # Or: /create-video

# ============================================================================
# HANDLER - Execution (Original Vision + DESIGN.md)
# ============================================================================

handler:
  file: handlers/video-creation.ts
  function: execute
  params:
    topic: $2  # Regex capture group
  timeout: 600000  # 10 minutes (video rendering takes time)

# ============================================================================
# WORKFLOW - Multi-Step Orchestration (DESIGN.md)
# ============================================================================

workflow:
  trackProgress: true
  createTask: false
  
  steps:
    - name: generate-script
      handler: handlers/generate-script.ts
      estimatedDuration: 30000
      
    - name: render-video
      handler: handlers/render-video.ts
      depends_on: [generate-script]
      estimatedDuration: 300000
      
    - name: generate-thumbnail
      handler: handlers/generate-thumbnail.ts
      depends_on: [render-video]
      estimatedDuration: 10000

# ============================================================================
# GUIDANCE - Multi-Turn Workflow (Original Vision)
# ============================================================================

guidance:
  on_success: |
    Video created successfully!
    
    Suggested next abilities:
    - upload-video: Upload to {{inputs.platform}}
    - thumbnail-generator: Create custom thumbnail
    - analytics-tracker: Track video performance
    
    Ask user: "Would you like me to upload the video to {{inputs.platform}} now?"
  
  on_failure: |
    Video creation failed.
    
    Common issues:
    - Check inputs are valid (topic, duration, platform)
    - Ensure platform credentials configured
    - Verify ffmpeg is installed
    
    Suggested abilities:
    - check-dependencies: Verify system requirements
    - configure-platform: Set up {{inputs.platform}} credentials

# ============================================================================
# PERMISSIONS - Safety (DESIGN.md)
# ============================================================================

permissions:
  allowedTools:
    - write
    - read
    - bash
  
  allowedPaths:
    - videos/**
    - scripts/**
    - thumbnails/**
  
  deniedPaths:
    - node_modules/**
    - .git/**
  
  requireConfirmation: false

# ============================================================================
# METADATA - Registry (DESIGN.md)
# ============================================================================

author: Darren Hinde
license: MIT
repository: https://github.com/company/abilities
tags: [video, content, youtube, tiktok]

dependencies:
  abilities: []
  skills: [video-production]
  npm: ["ffmpeg@^5.0.0"]
```

---

## 🎯 The Complete Vision

### Original Vision (Issue #33)
**Focus:** Automatic intent detection + context injection + validated inputs

**Key Features:**
- Pattern matching
- Instructions in system prompt
- Input/output schemas
- Conditional context loading
- Multi-turn guidance
- Agent scoping

### Current Design (DESIGN.md)
**Focus:** Production-ready architecture with comprehensive safety

**Key Additions:**
- 8-layer safety stack (loop prevention, rate limiting, sandboxing)
- Workflow orchestration (multi-step, dependencies)
- Progress tracking (long-running tasks)
- Registry support (publish/install/share)
- Conflict resolution (multiple matches)
- Developer experience (CLI tools, debugging)

### Complete Vision (Original + Current)
**Focus:** Powerful, safe, and easy-to-use orchestration layer

**Result:**
- ✅ Automatic intent detection (original)
- ✅ Context injection (original)
- ✅ Validated inputs/outputs (original)
- ✅ Conditional context (original)
- ✅ Multi-turn guidance (original)
- ✅ Agent scoping (original)
- ✅ Comprehensive safety (current)
- ✅ Workflow orchestration (current)
- ✅ Progress tracking (current)
- ✅ Registry support (current)
- ✅ Developer experience (current)

---

## 📝 Next Steps

### 1. Update DESIGN.md
Add the 4 missing features from original vision:
- [ ] Conditional context loading
- [ ] Agent-specific abilities
- [ ] Output schemas
- [ ] Multi-turn guidance

### 2. Update CHECKLIST.md
Add tasks for implementing original vision features:
- [ ] Phase 2.7: Conditional Context Loading
- [ ] Phase 2.8: Output Schemas
- [ ] Phase 2.9: Multi-Turn Guidance
- [ ] Phase 5.8: Agent Scoping

### 3. Implement Phase 2
Start with handler execution (current DESIGN.md):
- [ ] Handler context API
- [ ] Parameter extraction
- [ ] Validation
- [ ] Execution
- [ ] Safety mechanisms

### 4. Add Original Vision Features
After Phase 2, add missing features:
- [ ] Conditional context loading (optimization)
- [ ] Output schemas (type safety)
- [ ] Multi-turn guidance (UX)
- [ ] Agent scoping (organization)

---

## 🎉 Conclusion

**The original vision was brilliant** - it identified the core problem and proposed an elegant solution.

**The current design is exceptional** - it took the original vision and made it production-ready with comprehensive safety.

**The complete vision is powerful** - combining both gives us the best of both worlds:
- Automatic, efficient, and user-friendly (original)
- Safe, reliable, and production-ready (current)

**Result:** A world-class orchestration layer for AI agents.

---

**Original Vision:** [OpenAgentsControl #33](https://github.com/darrenhinde/OpenAgentsControl/issues/33)  
**Current Design:** [DESIGN.md](./DESIGN.md)  
**Safety Guide:** [SAFETY.md](./SAFETY.md)  
**Implementation:** [CHECKLIST.md](./CHECKLIST.md)

---

**Ability Control** - From vision to reality.
