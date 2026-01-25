# @opencode/control-guardrails

Ability-based guardrails for OpenCode agents. This plugin enables intelligent ability detection and context injection for AI agents running in OpenCode.

## What It Does

When an agent receives a message, ControlGuardrails:

1. **Detects** if the message matches any registered ability (using regex patterns)
2. **Injects** relevant context, tools, and constraints into the agent's context
3. **Scopes** the agent's behavior to the ability's constraints
4. **Logs** all detections for debugging and monitoring

## Installation

```bash
npm install @opencode/control-guardrails
```

## Quick Start

### 1. Add to OpenCode Configuration

In your `opencode.json`:

```json
{
  "plugins": [
    "@opencode/control-guardrails"
  ]
}
```

### 2. Create an Ability File

Create `abilities/explore.ability.yaml`:

```yaml
name: explore-codebase
description: Explores and analyzes the codebase structure
triggers:
  - pattern: '(explore|walk|navigate)\s+(the\s+)?(codebase|code)'
    examples:
      - "Explore the codebase"
      - "Walk me through the code"
context:
  hints:
    - "Start with directory structure"
    - "Identify key modules"
tools:
  - name: glob
    description: "Find files matching patterns"
  - name: read
    description: "Read file contents"
constraints:
  - "Focus on overview first"
```

### 3. Use It

Write a message in OpenCode:
```
"Explore the codebase"
```

The plugin will:
- Detect the "explore-codebase" ability
- Inject context with available tools
- Agent sees hints and constraints
- Agent acts within the ability's scope

## Ability Definition Format

```yaml
name: ability-name
description: What this ability does

triggers:
  - pattern: 'regex pattern'
    examples:
      - "Example 1"
      - "Example 2"
  - pattern: 'another pattern'
    examples:
      - "Example 3"

context:
  hints:
    - "Contextual hint 1"
    - "Contextual hint 2"
  constraints:
    - "Constraint 1"
    - "Constraint 2"

tools:
  - name: tool-name
    description: "What this tool does"
  - name: another-tool
    description: "Another tool"

timeout: 30000  # milliseconds (optional)
```

## How It Works

### Architecture

```
User Message
    ↓
Message Hook (message.updated event)
    ↓
GuardrailManager.processMessage()
    ├─ DetectTrigger: regex pattern matching
    ├─ LoadAbility: YAML file loading
    └─ FormatContext: markdown formatting
    ↓
Context Injected into Message
    ↓
Agent Sees:
- Available Tools
- Context Hints  
- Constraints
```

### Trigger Detection

Triggers are regex patterns matched against the user's message:

```yaml
triggers:
  - pattern: '(explore|analyze)\s+(codebase|code)'
```

This matches:
- "explore the codebase"
- "analyze this code"
- "explore code structure"

Confidence is scored based on:
- Pattern specificity (longer patterns = higher confidence)
- Match position (earlier matches = higher confidence)

### Context Injection

When an ability is detected, its context is formatted as markdown:

```markdown
## Ability Detected: explore-codebase

Explores and analyzes the codebase structure...

### Context Hints:
- Start with directory structure
- Identify key modules

### Available Tools:
- **glob**: Find files matching patterns
- **read**: Read file contents

### Constraints:
- Focus on overview first
```

This block is appended to the agent's context automatically.

## Configuration

### Plugin Options

Configuration via `opencode.json`:

```json
{
  "plugins": [
    {
      "name": "@opencode/control-guardrails",
      "config": {
        "abilitiesDir": "./abilities",
        "confidenceThreshold": 0.3
      }
    }
  ]
}
```

### Abilities Directory

Place all ability files in the `abilities/` directory:

```
project/
├── abilities/
│   ├── explore.ability.yaml
│   ├── debug.ability.yaml
│   └── refactor.ability.yaml
├── opencode.json
└── ...
```

Files ending in `.ability.yaml` are automatically loaded.

## Examples

### Example 1: Code Exploration

```yaml
name: explore
description: Explore project structure
triggers:
  - pattern: '(explore|walk|understand).+(codebase|code|project)'
tools:
  - name: glob
  - name: list
  - name: read
context:
  hints:
    - "Start with structure"
```

### Example 2: Debugging

```yaml
name: debug
description: Debug issues and find problems
triggers:
  - pattern: '(debug|find|locate).+(bug|error|issue)'
tools:
  - name: grep
  - name: read
  - name: run-test
context:
  hints:
    - "Check error messages first"
```

### Example 3: Refactoring

```yaml
name: refactor
description: Refactor code for better design
triggers:
  - pattern: '(refactor|improve|optimize).+(code|function|module)'
tools:
  - name: glob
  - name: read
  - name: modify
context:
  hints:
    - "Understand current structure"
    - "Identify improvement areas"
```

## API Reference

### GuardrailManager

```typescript
const manager = new GuardrailManager(context);
await manager.initialize();

// Process a message
const result = await manager.processMessage(userMessage);
// result.shouldInject: boolean
// result.ability: Ability | null
// result.formattedContext: string | null

// Get loaded abilities
const abilities = manager.getAbilities();
const ability = manager.getAbilityByName("explore");
```

### DetectTrigger

```typescript
const detector = new DetectTrigger();

// Detect matching ability
const result = detector.detectTrigger(messageText, abilities);
// result.matched: boolean
// result.ability: Ability | null
// result.confidence: number (0-1)
// result.extractedParams?: Record<string, string>

// Get all patterns (for logging)
const patterns = detector.getTriggerPatterns(abilities);
```

### FormatContext

```typescript
const formatter = new FormatContext();

// Format single ability
const block = formatter.formatAbilityContext(ability);

// Compact format
const compact = formatter.formatAbilityContextCompact(ability);

// Summary of all abilities
const summary = formatter.formatAbilitiesSummary(abilities);
```

## Logging

All actions are logged to OpenCode's logger:

```
[ControlGuardrails] Loaded 3 abilities from YAML files
[ControlGuardrails] Detected ability trigger: explore-codebase
[ControlGuardrails] Error in message hook: ...
```

## Troubleshooting

### No abilities loaded

```
Message: "No ability files found in abilities directory"
```

**Solution**: Create ability files in `abilities/` directory with `.ability.yaml` extension.

### Ability not triggering

```
Message: "Pattern didn't match"
```

**Solution**: Check regex patterns in ability definition. Test patterns with online regex tools.

### Invalid YAML

```
Message: "Failed to load ability from explore.ability.yaml"
```

**Solution**: Validate YAML syntax. All required fields: `name`, `description`, `triggers`.

## Next Steps (Phase 2-3)

- ✅ Phase 1 (Current): Ability detection + context injection
- ⏳ Phase 2: Validation hooks (check tools before execution)
- ⏳ Phase 3: Session state (track execution history)
- ⏳ Phase 4: Advanced (ability chaining, LLM-assisted triggers)

## Contributing

Submit issues and PRs to improve the plugin!

## License

MIT

---

**Ready to try it?** Check out the [examples](./abilities) directory for sample abilities.
