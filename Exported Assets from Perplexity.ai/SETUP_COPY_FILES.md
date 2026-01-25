# Copy These Files - Exact Locations

I've generated all the source files. Here's exactly where to copy each one:

## 1. Create the folder structure

```bash
mkdir -p packages/control-guardrails/{src/{core,triggers,abilities,context,hooks},abilities}
cd packages/control-guardrails
```

## 2. Copy TypeScript source files

**From**: Generated files in my context
**To**: Listed below

### Root src/ directory:
- `index.ts` → `src/index.ts`
- `types.ts` → `src/types.ts`

### src/core/ directory:
- `GuardrailManager.ts` → `src/core/GuardrailManager.ts`

### src/triggers/ directory:
- `DetectTrigger.ts` → `src/triggers/DetectTrigger.ts`

### src/abilities/ directory:
- `AbilitySchema.ts` → `src/abilities/AbilitySchema.ts`
- `LoadAbility.ts` → `src/abilities/LoadAbility.ts`

### src/context/ directory:
- `FormatContext.ts` → `src/context/FormatContext.ts`

### src/hooks/ directory:
- `MessageHook.ts` → `src/hooks/MessageHook.ts`

## 3. Copy configuration files

- `package.json` → `package.json` (in packages/control-guardrails/)
- `tsconfig.json` → `tsconfig.json` (in packages/control-guardrails/)
- `README.md` → `README.md` (in packages/control-guardrails/)

## 4. Copy ability files

- `explore.ability.yaml` → `abilities/explore.ability.yaml`

## 5. Final structure

After copying, your folder should look like this:

```
packages/control-guardrails/
├── src/
│   ├── index.ts
│   ├── types.ts
│   ├── core/
│   │   └── GuardrailManager.ts
│   ├── triggers/
│   │   └── DetectTrigger.ts
│   ├── abilities/
│   │   ├── AbilitySchema.ts
│   │   └── LoadAbility.ts
│   ├── context/
│   │   └── FormatContext.ts
│   └── hooks/
│       └── MessageHook.ts
├── abilities/
│   └── explore.ability.yaml
├── package.json
├── tsconfig.json
├── README.md
└── [dist/ will be created by build]
```

## 6. Build it

```bash
cd packages/control-guardrails
bun install
bun run build
```

## 7. Check it worked

```bash
ls -la dist/
```

You should see:
- `dist/index.js`
- `dist/index.d.ts`
- `dist/core/GuardrailManager.js`
- `dist/core/GuardrailManager.d.ts`
- etc...

## 8. Use it in OpenCode

Add to `opencode.json`:

```json
{
  "plugins": [
    "file:../../packages/control-guardrails"
  ]
}
```

Or if you're in the root:

```json
{
  "plugins": [
    "file:packages/control-guardrails"
  ]
}
```

## Files Generated

✅ 8 TypeScript files (~550 lines)
✅ 3 Config files
✅ 1 Example ability (YAML)
✅ Total: 12 files ready to copy

All files are complete and ready to use. No TODOs or placeholders.

## What Each File Does

| File | Purpose |
|------|---------|
| `index.ts` | Plugin entry point, OpenCode integration |
| `types.ts` | Shared type definitions |
| `GuardrailManager.ts` | Main orchestrator |
| `DetectTrigger.ts` | Regex pattern matching |
| `LoadAbility.ts` | YAML file loading |
| `AbilitySchema.ts` | Zod validation |
| `FormatContext.ts` | Markdown formatting |
| `MessageHook.ts` | Message event handler |
| `package.json` | NPM configuration |
| `tsconfig.json` | TypeScript configuration |
| `README.md` | User documentation |
| `explore.ability.yaml` | Example ability |

## Quick Copy Commands

If you want to automate copying (adjust paths as needed):

```bash
# Create structure
mkdir -p packages/control-guardrails/{src/{core,triggers,abilities,context,hooks},abilities}

# Copy files from wherever they're saved
cp index.ts packages/control-guardrails/src/
cp types.ts packages/control-guardrails/src/
cp GuardrailManager.ts packages/control-guardrails/src/core/
cp DetectTrigger.ts packages/control-guardrails/src/triggers/
cp AbilitySchema.ts packages/control-guardrails/src/abilities/
cp LoadAbility.ts packages/control-guardrails/src/abilities/
cp FormatContext.ts packages/control-guardrails/src/context/
cp MessageHook.ts packages/control-guardrails/src/hooks/
cp package.json packages/control-guardrails/
cp tsconfig.json packages/control-guardrails/
cp README.md packages/control-guardrails/
cp explore.ability.yaml packages/control-guardrails/abilities/
```

Then build:

```bash
cd packages/control-guardrails
bun install
bun run build
```

That's it! You're ready to use it.
