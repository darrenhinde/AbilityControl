# Testing Custom Abilities - Quick Guide

## 🐛 Issues Found & Fixed

### Issue 1: Custom Abilities Not Loading ✅ FIXED
**Problem**: Custom abilities weren't loading because the path resolution was incorrect.

**Root Cause**: The plugin was receiving `directory` (project root) but treating it as `.opencode` directory.

**Fix Applied**: Added `const opencodeDir = join(directory, ".opencode")` before calling `getAbilityDirectories()`

### Issue 2: Context Files Loading from Wrong Directory ✅ FIXED
**Problem**: Context files were always loading from built-in abilities directory, not custom abilities directory.

**Root Cause**: The code was hardcoded to use `join(__dirname, "..", "abilities")` for all abilities.

**Fix Applied**: 
- Added `_sourceDir` property to Ability type to track where each ability was loaded from
- Updated `loadAbilities()` to set `ability._sourceDir = directory`
- Updated context file loading to use `ability._sourceDir` instead of hardcoded path

**Status**: ✅ Both fixes applied and rebuilt

---

## 🚀 How to Test

### Step 1: Restart OpenCode

The plugin has been rebuilt with the fix. You need to restart OpenCode to load the new code:

1. **Exit OpenCode completely**
2. **Restart OpenCode**
3. **Wait for the startup toast** - You should see:
   ```
   ⚡ Ability Control Active
   Loaded 9 abilities: cookie-helper, test-ability, explore-codebase, 
   code-review, git-workflow, debug-helper, refactor-assistant, 
   testing-assistant, test-custom
   ```

### Step 2: Test Custom Abilities

Try these commands to trigger custom abilities:

#### Test 1: Code Review
**Type**: `review this code`

**Expected**:
- Toast: "⚡ Ability Activated: code-review (100% match)"
- Claude responds with code review guidance

#### Test 2: Git Workflow
**Type**: `create a new branch`

**Expected**:
- Toast: "⚡ Ability Activated: git-workflow (100% match)"
- Claude helps with git operations

#### Test 3: Debug Helper
**Type**: `debug this issue`

**Expected**:
- Toast: "⚡ Ability Activated: debug-helper (100% match)"
- Claude provides debugging assistance

#### Test 4: Testing Assistant (with context file!)
**Type**: `write a test`

**Expected**:
- Toast: "⚡ Ability Activated: testing-assistant (100% match)"
- Claude provides testing guidance
- **Context file loaded**: `testing-guide.md` content is injected

#### Test 5: Custom Ability Verification
**Type**: `verify custom ability loading`

**Expected**:
- Toast: "⚡ Ability Activated: test-custom (79% match)"
- Claude confirms custom abilities are working

---

## 📊 Check Logs

If abilities aren't triggering, check the logs:

```bash
# Find the latest log file
ls -lt .tmp/ability-control/*.log | head -1

# View the log
tail -100 .tmp/ability-control/[LATEST-LOG-FILE].log
```

### What to Look For

#### ✅ Success Indicators

```
[INFO] ✅ Built-in abilities loaded
{
  "total": 3,
  "enabled": 3,
  "abilities": ["cookie-helper", "test-ability", "explore-codebase"]
}

[INFO] ✅ Custom abilities loaded
{
  "directories": ["/Users/.../ability-control/.opencode/ability-control/abilities"],
  "count": 6,
  "abilities": ["code-review", "git-workflow", "debug-helper", "refactor-assistant", "testing-assistant", "test-custom"]
}

[INFO] ✅ Loaded 9 abilities
```

#### ❌ Problem Indicators

```
[INFO] ✅ Custom abilities loaded
{
  "directories": ["/Users/.../ability-control/ability-control/abilities"],  ← WRONG PATH!
  "count": 0,  ← NO ABILITIES!
  "abilities": []
}
```

If you see `count: 0`, the path is still wrong.

---

## 🔍 Debugging Steps

### 1. Verify Plugin is Rebuilt

```bash
grep "opencodeDir" .opencode/node_modules/@ability-control/plugin/dist/index.js
```

**Expected output**:
```javascript
const opencodeDir = join(directory, ".opencode");
const abilityDirs = configLoader.getAbilityDirectories(config, opencodeDir);
```

### 2. Verify Custom Abilities Exist

```bash
ls -la .opencode/ability-control/abilities/*.yaml
```

**Expected**: 6 ability files

### 3. Verify Config is Correct

```bash
cat .opencode/ability-control/config.json | grep abilityDirectories
```

**Expected**:
```json
"abilityDirectories": [
  "ability-control/abilities"
],
```

### 4. Run Test Script

```bash
bun run test-ability-loading.ts
```

**Expected**:
```
✅ Loaded 6 custom abilities
✅ Total abilities: 9
📊 Test Results: 8 passed, 0 failed
```

---

## 🎯 Expected Behavior

### On Startup

1. OpenCode loads the plugin
2. Plugin loads 3 built-in abilities
3. Plugin loads 6 custom abilities from `.opencode/ability-control/abilities/`
4. Toast shows: "Loaded 9 abilities"

### On Message

1. User types a message
2. Plugin checks all ability patterns
3. If match found:
   - Shows toast with ability name and confidence
   - Injects ability context into Claude's system prompt
   - Loads any context files
   - Claude responds with ability guidance

---

## 📝 Test Checklist

- [ ] Rebuilt plugin (`npm run build` in `packages/plugin/`)
- [ ] Restarted OpenCode completely
- [ ] Saw startup toast with "Loaded 9 abilities"
- [ ] Tested "review this code" → code-review activated
- [ ] Tested "create a new branch" → git-workflow activated
- [ ] Tested "debug this issue" → debug-helper activated
- [ ] Tested "write a test" → testing-assistant activated
- [ ] Tested "verify custom ability loading" → test-custom activated
- [ ] Checked logs show 6 custom abilities loaded
- [ ] Context file loaded for testing-assistant

---

## 🆘 Still Not Working?

### Check These:

1. **Did you restart OpenCode?**
   - Must completely exit and restart, not just reload

2. **Is the plugin installed?**
   ```bash
   ls .opencode/node_modules/@ability-control/plugin/
   ```

3. **Is the plugin enabled in config?**
   ```bash
   cat .opencode/opencode.json
   ```
   Should have: `"plugin": ["ability-control"]`

4. **Are the abilities in the right place?**
   ```bash
   ls .opencode/ability-control/abilities/
   ```

5. **Check the latest log file**
   ```bash
   tail -200 .tmp/ability-control/*.log | grep -E "(abilities loaded|ABILITY DETECTED)"
   ```

---

## 🎉 Success Criteria

You'll know it's working when:

1. ✅ Startup toast shows "Loaded 9 abilities"
2. ✅ Typing trigger phrases shows activation toast
3. ✅ Claude responds with ability-specific guidance
4. ✅ Logs show 6 custom abilities loaded
5. ✅ Context files load (check logs for "📄 Context files loaded")

---

## 📞 Need Help?

If custom abilities still aren't loading after following this guide:

1. Share the latest log file
2. Share output of `bun run test-ability-loading.ts`
3. Share output of `cat .opencode/ability-control/config.json`

---

**Last Updated**: January 26, 2026
**Fix Applied**: Path resolution for custom abilities
**Status**: Ready to test
