# Ability Control Plugin

**Core Idea**: OpenCode plugin that provides intent-driven orchestration for AI agents. Automatically detects user intent via regex patterns, injects relevant context into Claude's system prompt, and executes multi-step workflows with state management.

**Last Updated**: 2026-01-27

---

## Key Points

- **Auto-detection**: Monitors user messages and matches against ability triggers (regex patterns)
- **Context injection**: Injects hints, tools, constraints, and external markdown files into Claude's system prompt
- **Workflow orchestration**: Executes multi-step workflows with state persistence, drift prevention, and rollback
- **Custom abilities**: Users create YAML files defining triggers, context, tools, and workflows
- **Safety-first**: 8-layer safety stack prevents infinite loops, false positives, and dangerous operations

---

## Three-Layer Architecture

```
┌─────────────────────────────────────┐
│   1. PATTERN DETECTION              │
│   Regex matching with confidence    │
└──────────────┬──────────────────────┘
               ↓
┌─────────────────────────────────────┐
│   2. CONTEXT INJECTION              │
│   Injects into system prompt        │
└──────────────┬──────────────────────┘
               ↓
┌─────────────────────────────────────┐
│   3. WORKFLOW ORCHESTRATION         │
│   Multi-step execution + state      │
└─────────────────────────────────────┘
```

---

## Quick Example

```yaml
# testing-assistant.ability.yaml
name: testing-assistant
triggers:
  - pattern: "(write|create) (a |)test"
    confidence: 0.9

context:
  hints:
    - "Follow AAA pattern"
  files:
    - path: "context/testing-guide.md"
  tools:
    - name: write
      description: "Write test files"
```

**Flow**:
1. User: "write a test for this function"
2. Pattern matcher detects `testing-assistant` (95% confidence)
3. Plugin injects context into Claude's system prompt
4. Claude sees testing guide and responds accordingly

---

## Project Structure

```
packages/
├── plugin/              # Main OpenCode plugin
│   ├── src/
│   │   ├── index.ts                # Plugin entry point
│   │   ├── pattern-matcher.ts      # Regex matching
│   │   ├── context-formatter.ts    # Format context
│   │   ├── ability-loader.ts       # Load YAML abilities
│   │   └── workflow/               # Orchestration
│   │       ├── orchestrator.ts
│   │       ├── state-machine.ts
│   │       ├── drift-prevention.ts
│   │       └── handler-executor.ts
│   └── abilities/       # Built-in abilities
├── cli/                 # CLI tool
└── shared/              # Shared types
```

---

## Implementation Status

**✅ Phase 1: Context Injection (COMPLETE)**
- Pattern detection, context injection, custom abilities, configuration

**✅ Phase 2: Workflow Orchestration (COMPLETE)**
- Multi-step workflows, handler execution, state management, drift prevention, rollback

**⏳ Phase 3: Advanced Features (PLANNED)**
- Input/output schemas, multi-turn guidance, registry support, CLI tools

---

## Reference

- **Full docs**: `docs/vision/VISION.md`, `docs/design/ARCHITECTURE.md`
- **Safety**: `docs/design/SAFETY.md`
- **Implementation**: `IMPLEMENTATION-COMPLETE.md`

**Related**:
- [pattern-injection.md](pattern-injection.md) - How pattern detection works
- [workflow-orchestration.md](workflow-orchestration.md) - Workflow system
- [safety-mechanisms.md](safety-mechanisms.md) - Security features
- [../lookup/project-structure.md](../lookup/project-structure.md) - File organization
- [../lookup/test-coverage.md](../lookup/test-coverage.md) - Testing status
