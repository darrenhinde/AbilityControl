# Project Structure

**Purpose**: Directory organization and file locations for the Ability Control plugin

**Last Updated**: 2026-01-27

---

## Root Structure

```
ability-control/
├── packages/           # Monorepo packages
│   ├── plugin/        # Main OpenCode plugin
│   ├── cli/           # CLI tool (npx ability-control)
│   └── shared/        # Shared types
├── .opencode/         # User's custom abilities
├── docs/              # Documentation
├── testing-framework/ # Separate testing framework
└── .tmp/              # Temporary files (workflows, logs)
```

---

## Plugin Package (`packages/plugin/`)

```
packages/plugin/
├── src/
│   ├── index.ts                    # Plugin entry point
│   ├── pattern-matcher.ts          # Regex pattern matching
│   ├── context-formatter.ts        # Format ability context
│   ├── context-file-loader.ts      # Load external markdown
│   ├── ability-loader.ts           # Load YAML abilities
│   ├── config-loader.ts            # Load user config
│   ├── ability-schema.ts           # Zod schema for abilities
│   ├── config-schema.ts            # Zod schema for config
│   ├── logger.ts                   # Logging system
│   ├── types.ts                    # TypeScript types
│   └── workflow/                   # Workflow orchestration
│       ├── orchestrator.ts         # Main workflow controller
│       ├── state-machine.ts        # Workflow state management
│       ├── drift-prevention.ts     # Prevent agent drift
│       ├── handler-executor.ts     # Execute TypeScript handlers
│       └── __tests__/              # Test suite
│           ├── security-validation.test.ts
│           ├── failure-modes.test.ts
│           ├── integration.test.ts
│           ├── rollback.test.ts
│           └── fixtures/           # Test fixtures
│               └── handlers/
├── abilities/                      # Built-in abilities
│   ├── explore.ability.yaml
│   ├── cookie.ability.yaml
│   └── test.ability.yaml
├── dist/                           # Compiled output
└── package.json
```

---

## User Custom Abilities (`.opencode/`)

```
.opencode/
└── ability-control/
    ├── config.json                 # User configuration
    ├── abilities/                  # Custom abilities
    │   ├── code-review.ability.yaml
    │   ├── git-workflow.ability.yaml
    │   ├── debug-helper.ability.yaml
    │   ├── refactor-assistant.ability.yaml
    │   ├── testing-assistant.ability.yaml
    │   └── test-workflow.ability.yaml
    ├── handlers/                   # TypeScript handlers
    │   ├── test-step-1.ts
    │   ├── test-step-2.ts
    │   └── test-step-3.ts
    ├── context/                    # Shared context files
    │   └── testing-guide.md
    └── README.md                   # User guide
```

---

## Documentation (`docs/`)

```
docs/
├── vision/
│   └── VISION.md                   # Original vision
├── design/
│   ├── ARCHITECTURE.md             # Architecture design
│   └── SAFETY.md                   # Safety mechanisms
├── development/
│   └── CHECKLIST.md                # Implementation roadmap
└── guides/
    └── PLUGIN-DEVELOPMENT.md       # Plugin development guide
```

---

## Temporary Files (`.tmp/`)

```
.tmp/
├── ability-control/
│   ├── logs/                       # Session logs
│   │   └── {sessionID}.log
│   └── workflows/                  # Workflow state
│       └── {workflowId}.json
└── archive/                        # Archived summaries
    └── harvested/
        └── {date}/
```

---

## Key Files

| File | Purpose | Location |
|------|---------|----------|
| Plugin entry | Main plugin code | `packages/plugin/src/index.ts` |
| Pattern matcher | Regex matching | `packages/plugin/src/pattern-matcher.ts` |
| Workflow orchestrator | Workflow execution | `packages/plugin/src/workflow/orchestrator.ts` |
| Security tests | Security validation | `packages/plugin/src/workflow/__tests__/security-validation.test.ts` |
| Built-in abilities | Example abilities | `packages/plugin/abilities/*.ability.yaml` |
| Custom abilities | User abilities | `.opencode/ability-control/abilities/*.ability.yaml` |
| User config | Configuration | `.opencode/ability-control/config.json` |
| Vision doc | Original vision | `docs/vision/VISION.md` |
| Architecture doc | Design details | `docs/design/ARCHITECTURE.md` |
| Safety doc | Security features | `docs/design/SAFETY.md` |

---

## Package Dependencies

```
ability-control (root)
├── packages/plugin
│   ├── @opencode-ai/plugin (peer)
│   ├── yaml
│   └── zod
├── packages/cli
│   └── prompts
└── packages/shared
    └── zod
```

---

## Reference

- **README**: `README.md` - Project overview
- **Implementation**: `IMPLEMENTATION-COMPLETE.md` - Current status
- **Custom abilities**: `CUSTOM-ABILITIES-IMPLEMENTATION.md` - Ability system

**Related**:
- [../concepts/ability-control.md](../concepts/ability-control.md) - Overall architecture
- [test-coverage.md](test-coverage.md) - Testing status
