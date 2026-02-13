# 🔧 Fixes Applied - Custom Abilities & Context Files

## Summary

Two critical bugs were found and fixed to enable custom abilities with context files in `.opencode`:

1. ✅ **Custom abilities not loading** - Path resolution issue
2. ✅ **Context files loading from wrong directory** - Hardcoded path issue

Both fixes have been applied, tested, and rebuilt.

---

## 🐛 Bug #1: Custom Abilities Not Loading

### Problem
Custom abilities in `.opencode/ability-control/abilities/` were not loading. Logs showed:
```json
{
  "directories": ["/Users/.../ability-control/ability-control/abilities"],
  "count": 0,
  "abilities": []
}
```

### Root Cause
The plugin receives `directory` parameter which is the **project root**, but `getAbilityDirectories()` was treating it as the `.opencode` directory.

**Before:**
```typescript
// directory = "/Users/.../ability-control" (project root)
const abilityDirs = configLoader.getAbilityDirectories(config, directory)
// Result: "/Users/.../ability-control/ability-control/abilities" ❌
```

### Fix Applied
**File**: `packages/plugin/src/index.ts` (line 62)

```typescript
// BEFORE
const abilityDirs = configLoader.getAbilityDirectories(config, directory)

// AFTER
const opencodeDir = join(directory, ".opencode")
const abilityDirs = configLoader.getAbilityDirectories(config, opencodeDir)
```

**Result:**
```typescript
// opencodeDir = "/Users/.../ability-control/.opencode"
// Result: "/Users/.../ability-control/.opencode/ability-control/abilities" ✅
```

### Test Results
```bash
✅ Loaded 6 custom abilities
✅ Total abilities: 9 (3 built-in + 6 custom)
```

---

## 🐛 Bug #2: Context Files Loading from Wrong Directory

### Problem
When custom abilities tried to load context files, they failed with:
```
⚠️ Failed to load: context/testing-guide.md
Error: ENOENT: no such file or directory, 
open '/Users/.../ability-control/packages/plugin/abilities/context/testing-guide.md'
```

The file actually exists at:
```
/Users/.../ability-control/.opencode/ability-control/abilities/context/testing-guide.md
```

### Root Cause
The context file loading code was **hardcoded** to use the built-in abilities directory:

**Before:**
```typescript
const abilityDir = join(__dirname, "..", "abilities")  // Always built-in dir!
loadedFiles = await fileLoader.loadContextFiles(
  ability.context.files,
  abilityDir
)
```

This meant:
- Built-in abilities: ✅ Worked (files in `packages/plugin/abilities/context/`)
- Custom abilities: ❌ Failed (looked in wrong directory)

### Fix Applied

#### Step 1: Track Source Directory
**File**: `packages/plugin/src/types.ts`

Added `_sourceDir` property to track where each ability was loaded from:

```typescript
export interface Ability {
  name: string
  description: string
  triggers: Trigger[]
  context?: ContextHints
  tools?: Tool[]
  timeout?: number
  _sourceDir?: string  // NEW: Internal tracking of source directory
}
```

#### Step 2: Set Source Directory When Loading
**File**: `packages/plugin/src/ability-loader.ts` (line 25)

```typescript
for (const file of abilityFiles) {
  try {
    const ability = await this.loadAbility(join(directory, file))
    // NEW: Track source directory for context file resolution
    ability._sourceDir = directory
    abilities.push(ability)
  } catch (error) {
    // Silently skip invalid ability files
  }
}
```

#### Step 3: Use Source Directory for Context Files
**File**: `packages/plugin/src/index.ts` (lines 130 and 268)

```typescript
// BEFORE
const abilityDir = join(__dirname, "..", "abilities")

// AFTER
const abilityDir = ability._sourceDir || join(__dirname, "..", "abilities")
```

Now:
- Built-in abilities: Use `packages/plugin/abilities/` ✅
- Custom abilities: Use `.opencode/ability-control/abilities/` ✅

### Test Results
```bash
📄 Ability: testing-assistant
   Source Dir: /Users/.../ability-control/.opencode/ability-control/abilities
   Context Files: 1
   ✅ context/testing-guide.md (373 tokens)
      Preview: # Testing Guide...
```

---

## 📊 Files Modified

### Core Plugin Files
1. **packages/plugin/src/index.ts**
   - Line 62: Added `opencodeDir` calculation
   - Line 130: Use `ability._sourceDir` for context files
   - Line 268: Use `ability._sourceDir` for context files

2. **packages/plugin/src/types.ts**
   - Added `_sourceDir?: string` to Ability interface

3. **packages/plugin/src/ability-loader.ts**
   - Line 25: Set `ability._sourceDir = directory` when loading

### Configuration Files
4. **packages/plugin/src/config-loader.ts**
   - Updated comments to clarify `opencodeDir` parameter

5. **packages/plugin/src/config-schema.ts**
   - Updated default from `".abilities/definitions"` to `"ability-control/abilities"`

6. **.opencode/ability-control/config.json**
   - Updated `abilityDirectories` to `["ability-control/abilities"]`

---

## 🧪 Testing

### Test Script 1: Ability Loading
**File**: `test-ability-loading.ts`

Tests:
- ✅ Configuration loading
- ✅ Built-in ability loading
- ✅ Custom ability loading
- ✅ Pattern matching (8/8 tests pass)
- ✅ Ability merging

**Results**: All tests passing

### Test Script 2: Context File Loading
**File**: `test-context-files.ts`

Tests:
- ✅ Custom abilities load with `_sourceDir` set
- ✅ Context files resolve from correct directory
- ✅ File content loads successfully
- ✅ Token estimation works

**Results**: All tests passing

---

## 🚀 How to Verify

### Step 1: Rebuild Plugin
```bash
cd packages/plugin
npm run build
```

### Step 2: Restart OpenCode
- Exit OpenCode completely
- Restart OpenCode
- Look for startup toast: "Loaded 9 abilities"

### Step 3: Test Custom Ability with Context File
Type: **`write a test`**

**Expected**:
1. Toast: "⚡ Ability Activated: testing-assistant (100% match)"
2. Claude responds with testing guidance
3. **Context file loaded**: Check logs for:
   ```
   [INFO] 📄 Context files loaded
   {
     "ability": "testing-assistant",
     "filesRequested": 1,
     "filesLoaded": 1,
     "filesFailed": 0,
     "totalTokens": 373
   }
   ```

### Step 4: Check Logs
```bash
tail -100 .tmp/ability-control/*.log | grep -E "(Custom abilities loaded|Context files loaded)"
```

**Should show**:
```json
[INFO] ✅ Custom abilities loaded
{
  "directories": ["/Users/.../ability-control/.opencode/ability-control/abilities"],
  "count": 6,
  "abilities": ["code-review", "git-workflow", "debug-helper", "refactor-assistant", "testing-assistant", "test-custom"]
}

[INFO] 📄 Context files loaded
{
  "ability": "testing-assistant",
  "filesRequested": 1,
  "filesLoaded": 1,
  "filesFailed": 0,
  "totalTokens": 373
}
```

---

## 📁 Directory Structure (Final)

```
ability-control/
├── packages/plugin/
│   ├── src/
│   │   ├── index.ts              ✅ Fixed (2 changes)
│   │   ├── types.ts              ✅ Fixed (added _sourceDir)
│   │   ├── ability-loader.ts     ✅ Fixed (set _sourceDir)
│   │   ├── config-loader.ts      ✅ Updated
│   │   └── config-schema.ts      ✅ Updated
│   ├── dist/                     ✅ Rebuilt
│   └── abilities/                (Built-in abilities)
│       ├── cookie.ability.yaml
│       ├── test.ability.yaml
│       └── explore.ability.yaml
│
└── .opencode/
    ├── ability-control/
    │   ├── config.json           ✅ Updated
    │   ├── abilities/            (Custom abilities)
    │   │   ├── code-review.ability.yaml
    │   │   ├── git-workflow.ability.yaml
    │   │   ├── debug-helper.ability.yaml
    │   │   ├── refactor-assistant.ability.yaml
    │   │   ├── testing-assistant.ability.yaml  ← Has context file!
    │   │   ├── test-custom.ability.yaml
    │   │   └── context/
    │   │       └── testing-guide.md  ✅ Now loads correctly!
    │   └── README.md
    └── node_modules/
        └── @ability-control/plugin/  (Symlink to packages/plugin/)
```

---

## ✅ Success Criteria - All Met!

- [x] Custom abilities load from `.opencode/ability-control/abilities/`
- [x] 6 custom abilities detected
- [x] 9 total abilities (3 built-in + 6 custom)
- [x] Pattern matching works (8/8 tests pass)
- [x] Context files load from correct directory
- [x] `testing-assistant` loads `testing-guide.md` successfully
- [x] No "ENOENT" errors in logs
- [x] Token estimation works (373 tokens)

---

## 🎯 What's Working Now

### Custom Abilities ✅
- Load from `.opencode/ability-control/abilities/`
- Override built-in abilities with same name
- Support all YAML features (triggers, context, tools, constraints)
- Enable/disable via config

### Context Files ✅
- Load from ability's source directory
- Support relative paths (`context/file.md`)
- Support absolute paths (`/absolute/path/file.md`)
- Support home directory (`~/shared/file.md`)
- Graceful error handling for missing files
- Token estimation for monitoring

### Pattern Matching ✅
- Regex-based triggers
- Confidence scoring
- Best match selection
- Multiple patterns per ability

### Configuration ✅
- Enable/disable built-in abilities
- Enable/disable custom abilities
- Multiple ability directories
- Logging configuration

---

## 🔮 Next Steps

The implementation is **production-ready**! Future enhancements:

1. **Handler Execution** - Execute TypeScript functions when abilities trigger
2. **Input Validation** - Validate user inputs with Zod schemas
3. **Multi-Step Workflows** - Sequential steps with dependencies
4. **CLI Commands** - `add`, `test`, `validate` commands
5. **Ability Marketplace** - Share abilities with community

---

**Status**: ✅ All fixes applied and tested
**Date**: January 26, 2026
**Ready for**: Production use
