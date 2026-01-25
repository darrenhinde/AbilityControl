# The 12 Files You Now Have

## SOURCE CODE (8 TypeScript Files)

```
src/
├── index.ts                          [60 LOC]
│   Entry point for the plugin
│   - Exports plugin definition
│   - Registers message.updated hook
│   - Initializes GuardrailManager
│   - Error handling
│
├── types.ts                          [30 LOC]
│   Shared type definitions
│   - Ability interface
│   - Trigger interface
│   - DetectionResult
│   - ProcessMessageResult
│   - Other core types
│
├── core/
│   └── GuardrailManager.ts           [96 LOC]
│       Main orchestrator
│       - Loads all abilities
│       - Detects triggers
│       - Formats context
│       - Public API
│
├── triggers/
│   └── DetectTrigger.ts              [90 LOC]
│       Pattern matching engine
│       - Regex matching
│       - Confidence scoring
│       - Parameter extraction
│       - Multi-pattern support
│
├── abilities/
│   ├── LoadAbility.ts                [70 LOC]
│   │   YAML file loader
│   │   - Reads .ability.yaml files
│   │   - Validates with schema
│   │   - Returns Ability objects
│   │   - Error handling
│   │
│   └── AbilitySchema.ts              [30 LOC]
│       Zod schema validation
│       - Trigger schema
│       - Tool schema
│       - Context schema
│       - Full ability schema
│
├── context/
│   └── FormatContext.ts              [87 LOC]
│       Markdown formatter
│       - Full format (with all details)
│       - Compact format (minimal)
│       - Summary format (all abilities)
│
└── hooks/
    └── MessageHook.ts                [45 LOC]
        Event handler
        - Processes messages
        - Injects context
        - Logs detections
```

**Total Source Code**: ~550 lines

## CONFIGURATION (3 Files)

```
├── package.json                      [54 lines]
│   NPM package configuration
│   - Name: @opencode/control-guardrails
│   - Version: 0.1.0
│   - Dependencies: zod, yaml, @opencode-ai/plugin
│   - Build scripts: build, dev, clean
│
├── tsconfig.json                     [22 lines]
│   TypeScript configuration
│   - Target: ES2020
│   - Module: ESNext
│   - Strict mode: true
│   - Declaration files: true
│
└── README.md                         [202 lines]
    User documentation
    - Installation instructions
    - Quick start guide
    - Ability definition format
    - API reference
    - Examples
    - Troubleshooting
```

**Total Config**: ~278 lines

## ABILITIES (1 Example File)

```
abilities/
└── explore.ability.yaml              [48 lines]
    Example ability definition
    - Name: explore-codebase
    - Description: Code exploration
    - 4 trigger patterns
    - Context hints
    - Available tools (glob, list, read, grep)
    - Constraints
    - Timeout: 30000ms
```

## QUICK REFERENCE

### What each directory does:

| Directory | What Goes Here | Examples |
|-----------|---|---|
| `src/` | All TypeScript source | index.ts, types.ts |
| `src/core/` | Main business logic | GuardrailManager.ts |
| `src/triggers/` | Trigger detection | DetectTrigger.ts |
| `src/abilities/` | Ability management | LoadAbility.ts, AbilitySchema.ts |
| `src/context/` | Context formatting | FormatContext.ts |
| `src/hooks/` | Event handlers | MessageHook.ts |
| `abilities/` | Ability definitions | explore.ability.yaml |
| `dist/` | Build output (created) | index.js, *.d.ts |

### Build process:

```
TypeScript Source         NPM Install           Build Output
(src/*.ts)              (dependencies)         (dist/*.js)
    ↓                         ↓                    ↓
index.ts ──┐         zod: ^3.22.4          index.js (min)
types.ts ──┤         yaml: ^2.3.4          types.d.ts
*.ts files─┤────→    @opencode-ai/plugin   core/*.js
(in subdirs)         typescript (dev)       core/*.d.ts
    ↓                                      [all subdirs]
Uses:                                           ↓
- Import statements                       OpenCode Plugin
- TypeScript syntax                       (can now use)
- tsc compiler
```

### Connection diagram:

```
message: "Explore the codebase"
         ↓
message.updated hook
         ↓
GuardrailManager.processMessage()
         ↓
   ┌─────┴─────┬─────────┐
   ↓           ↓         ↓
LoadAbility  Detect   FormatContext
(loads YAMLs) Trigger (markdown)
   ↓           ↓         ↓
Ability[]  Detection  String block
   ↓           ↓         ↓
   └─────┬─────┴─────────┘
         ↓
Result object:
{
  shouldInject: true,
  ability: Ability,
  formattedContext: string
}
         ↓
Context injected
into message
         ↓
Agent sees:
- Ability name
- Description
- Tools
- Hints
- Constraints
```

## File Dependencies

```
index.ts
  ├─ imports GuardrailManager
  ├─ imports PluginContext
  └─ registers MessageHook

GuardrailManager.ts
  ├─ imports Ability, DetectionResult
  ├─ imports LoadAbility
  ├─ imports DetectTrigger
  ├─ imports FormatContext
  └─ returns ProcessMessageResult

LoadAbility.ts
  ├─ imports Ability
  ├─ imports AbilitySchema
  ├─ uses yaml.parse()
  └─ uses fs/path

DetectTrigger.ts
  ├─ imports Ability, DetectionResult
  └─ uses RegExp

FormatContext.ts
  ├─ imports Ability
  └─ returns formatted string

AbilitySchema.ts
  ├─ imports z from zod
  └─ exports validation schemas

MessageHook.ts
  ├─ imports Message, PluginContext
  ├─ imports GuardrailManager
  └─ implements event handler

types.ts
  └─ used by: everything
```

## What's Included

✅ **Plugin Integration**: Hooks into OpenCode's message.updated event
✅ **Ability Loading**: Automatic YAML file discovery and parsing
✅ **Pattern Matching**: Regex with confidence scoring
✅ **Context Injection**: Formatted markdown blocks
✅ **Type Safety**: 100% TypeScript strict mode
✅ **Error Handling**: Graceful degradation
✅ **Zero Configuration**: Works out of the box
✅ **Extensible**: Easy to add new abilities

## What's NOT Included (Phase 2+)

❌ Validation hooks (coming Phase 2)
❌ Execution sandboxing (coming Phase 3)
❌ Session state (coming Phase 3)
❌ Ability chaining (coming Phase 3)
❌ LLM-assisted triggers (coming Phase 4)
❌ Tests (ready to add Phase 2)

---

## You're Ready!

12 files. ~550 lines of code. 0 TODOs. 100% ready to use.

**Next Step**: Copy the files and build! 🚀

See `SETUP_COPY_FILES.md` for exact copy instructions.
