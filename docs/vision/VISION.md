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

> **"Abilities are YAML-defined capabilities that teach OpenCode agents WHEN and HOW to use tools through injected instructions, with validated inputs, deterministic execution, and multi-turn workflow guidance."**

**Formula:**
```
Ability = Instructions (YAML) + Execution (TypeScript or Script)
```

---

## 🧩 The Three Pillars

### 1. **Automatic Intent Detection**

**Problem:** Claude has to manually invoke skills with `mcp_skill` tool.

**Solution:** Pattern matching automatically detects when to activate abilities.

```yaml
name: video-creation
triggers:
  - pattern: "create (a |an |)video about (\w+)"
    examples:
      - "create a video about cooking"
      - "create video about travel"
```

**Result:**
- ✅ No manual tool calls needed
- ✅ Claude doesn't need to remember which skills exist
- ✅ Faster response time

### 2. **Context Injection**

**Problem:** Claude has to load context manually, wasting tokens and time.

**Solution:** Inject ability instructions directly into Claude's system prompt.

```yaml
name: video-creation
instructions: |
  Create videos with video-creation.
  
  Use when: User asks for video content
  Requires: topic, duration, platform
  Returns: Video path, script path, next steps
```

**How It Works:**
```
1. User sends message
2. Pattern matcher detects: video-creation
3. System injects into Claude's prompt:
   
   ## Available Abilities
   
   ### Video Creation
   Create videos with video-creation.
   
   Use when: User asks for video content
   Requires: topic, duration, platform
   Returns: Video path, script path, next steps

4. Claude sees this as built-in knowledge
5. Claude responds using ability context
```

**Result:**
- ✅ Context is always available (no manual loading)
- ✅ Saves tokens (no repeated skill lookups)
- ✅ Faster (context pre-loaded)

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
| **Invocation** | Manual (`mcp_skill`) | Manual (`/command`) | Automatic (pattern) |
| **Context** | Loaded on demand | Loaded on demand | Injected into system prompt |
| **Inputs** | Freeform | Freeform | Validated schema |
| **Execution** | Instructions only | Workflow steps | Instructions + Handler |
| **Multi-turn** | No guidance | No guidance | Workflow orchestration |
| **Visibility** | Hidden until called | Hidden until called | Always visible (if enabled) |
| **When to use** | Detailed instructions | Complex workflows | Intent detection |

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

### What Should Be Added to DESIGN.md (From Original Vision)

1. ⏳ **Conditional context loading** - Load files based on input values
2. ⏳ **Agent-specific abilities** - Scope abilities per agent
3. ⏳ **Output schemas** - Define what handlers return
4. ⏳ **Multi-turn guidance** - `on_success`, `on_failure` hints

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
