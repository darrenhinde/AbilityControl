# ⚡ Ability Control

**Intent-driven orchestration for AI agents** - Detects user intent patterns, injects context into Claude's messages, and executes custom workflows.

[![npm version](https://img.shields.io/npm/v/ability-control.svg)](https://www.npmjs.com/package/ability-control)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## What is Ability Control?

Ability Control is an [OpenCode](https://opencode.ai) plugin that automatically detects user intent and guides Claude's behavior through **abilities** - reusable patterns that inject context, suggest tools, and enforce constraints.

### Key Features

- 🎯 **Intent Detection** - Automatically detects user intent from message patterns
- 💉 **Context Injection** - Injects ability context into Claude's system prompt
- 🔧 **Tool Suggestions** - Recommends specific tools for each ability
- 🛡️ **Constraints** - Enforces rules and best practices
- 📦 **Custom Abilities** - Create your own abilities with simple YAML files
- 🎨 **Interactive CLI** - Setup wizard like shadcn/ui

---

## Installation

### 1. Install the Plugin

```bash
cd .opencode
npm install ability-control
```

### 2. Run Interactive Setup

```bash
npx ability-control init
```

This creates:
```
.opencode/ability-control/
├── config.json              # Configuration
├── abilities/               # Your custom abilities
├── handlers/                # TypeScript handlers (future)
└── schemas/                 # Validation schemas (future)
```

### 3. Register the Plugin

Add to `.opencode/opencode.json`:

```json
{
  "plugin": ["ability-control"]
}
```

### 4. Restart OpenCode

The plugin will load automatically and show a toast notification with loaded abilities.

---

## Quick Start

### Built-in Abilities

Ability Control comes with example abilities:

- **cookie-helper** - Detects baking/cookie mentions, provides baking tips
- **explore-codebase** - Detects codebase exploration requests, suggests tools

Try it:
```
Type: "I want to bake cookies"
Result: ⚡ Ability Activated: cookie-helper
```

### Create Your First Custom Ability

Create `.opencode/ability-control/abilities/my-ability.ability.yaml`:

```yaml
name: my-ability
version: 1.0.0
description: My custom ability

triggers:
  - pattern: "(my trigger|my phrase)"
    confidence: 0.9

context:
  hints:
    - What this ability does
    - Key information for Claude
  
  tools:
    - name: bash
      description: Run commands
    - name: read
      description: Read files
  
  constraints:
    - Keep responses professional
    - Always explain your reasoning
```

Restart OpenCode and type "my trigger" - your ability will activate!

---

## Configuration

Edit `.opencode/ability-control/config.json`:

### Enable/Disable Built-in Abilities

```json
{
  "builtInAbilities": {
    "cookie-helper": false,      // Disable this
    "explore-codebase": true     // Keep this
  }
}
```

### Add Custom Ability Directories

```json
{
  "abilityDirectories": [
    "abilities",                  // Default: .opencode/ability-control/abilities/
    "~/shared-abilities",         // Home directory
    "/absolute/path/abilities"    // Absolute path
  ]
}
```

### Configure Logging

```json
{
  "logging": {
    "level": "info",              // debug | info | warn | error
    "directory": ".tmp/ability-control"
  }
}
```

---

## Ability YAML Format

```yaml
name: ability-name
version: 1.0.0
description: What this ability does

# Trigger patterns (regex supported)
triggers:
  - pattern: "(keyword|phrase)"
    confidence: 0.9              # 0.0 - 1.0
    examples:
      - "Example user message"

# Context injected into Claude's system prompt
context:
  hints:
    - "Quick inline guidance"
    - "What to focus on"
  
  files:
    - path: "context/domain-knowledge.md"
      description: "Comprehensive domain expertise"
    - path: "context/best-practices.md"
      description: "Best practices guide"
  
  constraints:
    - "Rules to follow"
    - "Things to avoid"

# Tools available for this ability
tools:
  - name: bash
    description: "When to use this tool"
  - name: read
    description: "When to use this tool"

# Optional: Handler execution (future)
handler:
  file: handlers/my-handler.ts
  function: execute

# Optional: Input validation (future)
validation:
  schema: schemas/my-schema.ts
```

---

## Context Files

Abilities can reference **external context files** for rich, reusable knowledge:

### Why Context Files?

**Hints** are great for quick guidance, but **context files** are better for:
- Comprehensive domain knowledge (100+ lines)
- Reusable content across multiple abilities
- Team collaboration and version control
- Large knowledge bases that would clutter YAML

### Example

```yaml
context:
  hints:
    - "Use the methodology below"
  
  files:
    - path: "context/codebase-exploration.md"
      description: "Comprehensive exploration methodology"
    - path: "context/file-organization.md"
      description: "Common file organization patterns"
```

### File Resolution

- **Relative paths**: Resolved from ability directory
  - `context/guide.md` → `abilities/context/guide.md`
- **Absolute paths**: Used as-is
  - `/absolute/path/guide.md`
- **Home directory**: Expands `~/`
  - `~/shared/guide.md` → `/Users/you/shared/guide.md`

### Error Handling

Missing files don't break abilities:
```
⚠️ Failed to load: context/missing.md
Error: ENOENT: no such file or directory
```

The ability still activates with available context.

### Token Estimation

The plugin estimates token usage for monitoring:
```
[INFO] 📄 Context files loaded: 2 files, 2500 tokens
```

---

## How It Works

### 1. Pattern Detection

When you send a message, Ability Control checks all ability patterns:

```typescript
User: "I want to bake cookies"
Match: cookie-helper (pattern: "(cookie|bake|baking)")
Confidence: 95%
```

### 2. Context Loading

If the ability has context files, they're loaded from disk:

```
Loading: context/codebase-exploration.md (2000 tokens)
Loading: context/file-organization.md (500 tokens)
```

### 3. Context Injection

The ability's context (hints + files) is injected into Claude's system prompt:

```markdown
# ⚡ Active Ability: explore-codebase

## Context Hints
- Use the comprehensive methodology below
- Follow the systematic 4-phase approach

## Context Files

### Comprehensive codebase exploration methodology

# Codebase Exploration Methodology

## Phase 1: High-Level Overview (5 minutes)
...

## Available Tools
- glob: Find files by pattern
- read: Read file contents

## Constraints
- Follow the exploration methodology
- Organize findings clearly
```

### 4. Claude Responds

Claude sees the ability context (including file contents) and responds accordingly, using suggested tools and following constraints.

---

## CLI Commands

### `npx ability-control init`

Interactive setup wizard - creates config directory and example abilities.

```bash
npx ability-control init
```

### Future Commands (Coming Soon)

```bash
npx ability-control add <name>           # Create new ability
npx ability-control list                 # Show all abilities
npx ability-control enable <name>        # Enable ability
npx ability-control disable <name>       # Disable ability
npx ability-control validate             # Validate YAML syntax
```

---

## Examples

### Example 1: Code Review Ability

```yaml
name: code-review
description: Triggers when user requests code review

triggers:
  - pattern: "(review|check) (this|my) code"
    confidence: 0.85

context:
  hints:
    - User wants a thorough code review
    - Check for bugs, performance, and best practices
  
  tools:
    - name: read
      description: Read the code files
    - name: grep
      description: Search for patterns
  
  constraints:
    - Be constructive and specific
    - Suggest improvements with examples
    - Highlight security issues
```

### Example 2: Database Query Ability

```yaml
name: database-query
description: Helps with database queries

triggers:
  - pattern: "(database|db|sql) (query|select|insert)"
    confidence: 0.9

context:
  hints:
    - User needs help with database operations
    - Check for SQL injection vulnerabilities
  
  tools:
    - name: bash
      description: Run database commands
    - name: read
      description: Read schema files
  
  constraints:
    - Always use parameterized queries
    - Explain the query before executing
    - Warn about destructive operations
```

---

## Roadmap

### Phase 1: Context Injection ✅ (Complete)
- [x] Pattern detection
- [x] Context injection (hints)
- [x] Context files (external markdown)
- [x] Configuration system
- [x] CLI setup wizard

### Phase 2: Handler Execution ⏳ (Next)
- [ ] Execute TypeScript functions when abilities trigger
- [ ] Pass context (client, logger, input)
- [ ] Return results to Claude

### Phase 3: Input Validation ⏳
- [ ] Validate user inputs with Zod schemas
- [ ] Extract data from patterns (regex capture groups)
- [ ] Type-safe validation

### Phase 4: Multi-Step Workflows ⏳
- [ ] Sequential steps with dependencies
- [ ] Error handling and rollback
- [ ] User confirmations

---

## Debugging

### View Logs

```bash
tail -f .tmp/ability-control/*.log
```

### Check Loaded Abilities

Look for these log entries:
```
[INFO] ✅ Built-in abilities loaded: 2
[INFO] ✅ Custom abilities loaded: 1
[INFO] ✅ Loaded 3 abilities
```

### Test Pattern Matching

```
[DEBUG] Pattern matching results
[INFO] 🎯 ABILITY DETECTED: cookie-helper (confidence: 0.95)
```

---

## Contributing

Contributions welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests (when available)
5. Submit a pull request

---

## License

MIT © Darren Hinde

---

## Documentation

📚 **[Complete Documentation](docs/README.md)**

- [Vision & Design](docs/vision/VISION.md) - Original vision and evolution
- [Architecture](docs/design/ARCHITECTURE.md) - System design and principles
- [Safety](docs/design/SAFETY.md) - Comprehensive safety mechanisms
- [Checklist](docs/development/CHECKLIST.md) - Implementation roadmap
- [Plugin Development](docs/guides/PLUGIN-DEVELOPMENT.md) - Plugin development guide

---

## Links

- **GitHub**: https://github.com/darrenhinde/ability-control
- **Issues**: https://github.com/darrenhinde/ability-control/issues
- **OpenCode**: https://opencode.ai
- **Documentation**: [docs/](docs/README.md)

---

## Support

- 📖 [Documentation](docs/README.md)
- 🐛 [Report Bug](https://github.com/darrenhinde/ability-control/issues)
- 💡 [Request Feature](https://github.com/darrenhinde/ability-control/issues)

---

**Made with ⚡ for OpenCode**
