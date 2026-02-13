# Custom Abilities Guide

Welcome to Ability Control! This directory contains your custom abilities that extend Claude's capabilities.

## 📁 Directory Structure

```
.opencode/ability-control/
├── config.json              # Configuration
├── abilities/               # Your custom abilities
│   ├── *.ability.yaml      # Ability definitions
│   └── context/            # Shared context files
├── handlers/               # TypeScript handlers (future)
└── schemas/                # Validation schemas (future)
```

## 🚀 Quick Start

### 1. Create Your First Ability

Create a new file in `abilities/` with the `.ability.yaml` extension:

```yaml
# abilities/my-ability.ability.yaml
name: my-ability
version: 1.0.0
description: What this ability does

triggers:
  - pattern: '(keyword|phrase)'
    confidence: 0.9
    examples:
      - "Example user message"

context:
  hints:
    - "Quick guidance for Claude"
    - "What to focus on"
  
  constraints:
    - "Rules to follow"
    - "Things to avoid"

tools:
  - name: read
    description: "When to use this tool"

timeout: 30000
```

### 2. Enable Your Ability

Add it to `config.json`:

```json
{
  "customAbilities": {
    "my-ability": true
  }
}
```

### 3. Test It

Restart OpenCode and type your trigger phrase!

## 📝 Ability YAML Format

### Required Fields

```yaml
name: ability-name           # Unique identifier (kebab-case)
version: 1.0.0              # Semantic version
description: Brief description of what this ability does
```

### Triggers

Define patterns that activate this ability:

```yaml
triggers:
  - pattern: '(regex|pattern)'
    confidence: 0.9          # 0.0 - 1.0 (higher = more specific)
    examples:
      - "Example message 1"
      - "Example message 2"
```

**Pattern Tips:**
- Use regex for flexible matching: `(review|check) (this|my) code`
- Higher confidence = higher priority when multiple abilities match
- Test your patterns with the test script (see below)

### Context

Provide guidance to Claude when this ability activates:

```yaml
context:
  hints:
    - "Quick inline guidance"
    - "What Claude should focus on"
  
  files:
    - path: "context/guide.md"
      description: "Detailed methodology"
  
  constraints:
    - "Rules to follow"
    - "Things to avoid"
```

**Context Files:**
- Store large knowledge bases in separate markdown files
- Paths are relative to the ability directory
- Files are loaded and injected into Claude's context

### Tools

Suggest which tools Claude should use:

```yaml
tools:
  - name: read
    description: "Read files to review"
  - name: bash
    description: "Run commands"
  - name: grep
    description: "Search for patterns"
```

**Available Tools:**
- `read` - Read file contents
- `write` - Write files
- `edit` - Edit files
- `bash` - Execute commands
- `glob` - Find files by pattern
- `grep` - Search file contents

### Optional Fields

```yaml
timeout: 60000              # Milliseconds (default: 30000)
```

## 📚 Example Abilities

### Code Review

```yaml
name: code-review
version: 1.0.0
description: Systematic code review assistance

triggers:
  - pattern: '(review|check) (this|my) code'
    confidence: 0.85

context:
  hints:
    - "Perform thorough code review"
    - "Check for bugs, performance, security"
  
  constraints:
    - "Be constructive and specific"
    - "Provide code examples"
    - "Highlight security issues"

tools:
  - name: read
    description: "Read code files"
  - name: grep
    description: "Search for patterns"
```

### Git Workflow

```yaml
name: git-workflow
version: 1.0.0
description: Git operations and best practices

triggers:
  - pattern: '(commit|push|branch|merge)'
    confidence: 0.85

context:
  hints:
    - "Follow git best practices"
    - "Write clear commit messages"
  
  constraints:
    - "Check git status before operations"
    - "Use imperative mood in commits"
    - "Warn before destructive operations"

tools:
  - name: bash
    description: "Execute git commands"
```

### Testing Assistant

```yaml
name: testing-assistant
version: 1.0.0
description: Help write tests

triggers:
  - pattern: '(write|create) (a )?test'
    confidence: 0.9

context:
  hints:
    - "Follow testing best practices"
    - "Use AAA pattern (Arrange-Act-Assert)"
  
  files:
    - path: "context/testing-guide.md"
      description: "Testing methodology"
  
  constraints:
    - "Write descriptive test names"
    - "Test both success and failure cases"

tools:
  - name: read
    description: "Read code to test"
  - name: write
    description: "Write test files"
```

## 🧪 Testing Your Abilities

Run the test script to verify your abilities load correctly:

```bash
bun run test-ability-loading.ts
```

This will:
1. Load all abilities (built-in + custom)
2. Test pattern matching
3. Verify context files load
4. Show which abilities would trigger for test messages

## 🎯 Best Practices

### 1. Specific Triggers

❌ **Too broad:**
```yaml
triggers:
  - pattern: 'test'  # Matches too many things
```

✅ **Specific:**
```yaml
triggers:
  - pattern: '(write|create) (a )?test'
  - pattern: 'test (this|my) (code|function)'
```

### 2. Clear Hints

❌ **Vague:**
```yaml
hints:
  - "Help the user"
```

✅ **Specific:**
```yaml
hints:
  - "User wants a code review"
  - "Check for bugs, performance, and security"
  - "Provide specific examples and suggestions"
```

### 3. Actionable Constraints

❌ **Generic:**
```yaml
constraints:
  - "Be helpful"
```

✅ **Actionable:**
```yaml
constraints:
  - "Always check git status before destructive operations"
  - "Write commit messages in imperative mood"
  - "Suggest reviewing changes with git diff first"
```

### 4. Use Context Files for Large Content

❌ **Inline large content:**
```yaml
hints:
  - "Very long methodology that spans 100+ lines..."
```

✅ **External file:**
```yaml
files:
  - path: "context/methodology.md"
    description: "Comprehensive methodology"
```

## 🔧 Configuration

Edit `config.json` to control abilities:

```json
{
  "version": "1.0.0",
  
  "builtInAbilities": {
    "cookie-helper": false,      // Disable built-in
    "explore-codebase": true
  },
  
  "customAbilities": {
    "my-ability": true,          // Enable custom
    "old-ability": false         // Disable custom
  },
  
  "abilityDirectories": [
    "ability-control/abilities",  // Default location
    "~/shared-abilities"          // Additional location
  ],
  
  "logging": {
    "level": "info",              // debug | info | warn | error
    "directory": ".tmp/ability-control"
  }
}
```

## 📖 Context Files

### Creating Context Files

1. Create a `context/` directory in `abilities/`
2. Add markdown files with your knowledge base
3. Reference them in your ability:

```yaml
context:
  files:
    - path: "context/my-guide.md"
      description: "Comprehensive guide"
```

### File Resolution

- **Relative paths**: Resolved from `abilities/` directory
  - `context/guide.md` → `abilities/context/guide.md`
- **Absolute paths**: Used as-is
  - `/absolute/path/guide.md`
- **Home directory**: Expands `~/`
  - `~/shared/guide.md` → `/Users/you/shared/guide.md`

### Example Context File

```markdown
# Code Review Checklist

## Security
- [ ] No hardcoded secrets
- [ ] Input validation present
- [ ] SQL injection prevention

## Performance
- [ ] No N+1 queries
- [ ] Efficient algorithms
- [ ] Proper caching

## Maintainability
- [ ] Clear variable names
- [ ] Functions are focused
- [ ] Comments explain "why"
```

## 🐛 Troubleshooting

### Ability Not Loading

1. Check YAML syntax is valid
2. Verify file has `.ability.yaml` extension
3. Check logs in `.tmp/ability-control/`
4. Run test script to see errors

### Trigger Not Matching

1. Test your regex pattern
2. Check confidence score (higher = more specific)
3. Look for conflicts with other abilities
4. Run test script to see which ability matches

### Context File Not Found

1. Verify file path is correct
2. Check file exists in `abilities/context/`
3. Use absolute path for debugging
4. Check logs for specific error

## 📊 Viewing Logs

```bash
tail -f .tmp/ability-control/*.log
```

Look for:
- `✅ Custom abilities loaded: X`
- `🎯 ABILITY DETECTED: ability-name`
- `📄 Context files loaded: X files`

## 🚀 Advanced Features (Coming Soon)

### Handlers

Execute TypeScript functions when abilities trigger:

```yaml
handler:
  file: handlers/my-handler.ts
  function: execute
  params:
    key: value
```

### Validation

Validate user inputs with Zod schemas:

```yaml
validation:
  schema: schemas/my-schema.ts
```

### Workflows

Multi-step workflows with dependencies:

```yaml
workflow:
  trackProgress: true
  steps:
    - name: step1
      handler: handlers/step1.ts
    - name: step2
      handler: handlers/step2.ts
      depends_on: [step1]
```

## 📚 Resources

- [Main README](../../../README.md)
- [Plugin Documentation](../../../docs/guides/PLUGIN-DEVELOPMENT.md)
- [Examples](abilities/)
- [GitHub Issues](https://github.com/darrenhinde/ability-control/issues)

## 💡 Need Help?

- Check the example abilities in `abilities/`
- Run the test script to debug
- Check logs in `.tmp/ability-control/`
- Open an issue on GitHub

---

**Happy ability building! ⚡**
