# Ability Control Testing Framework

Vision-aligned testing system for the Ability Control plugin.

---

## 🎯 Purpose

Test the ability control plugin's core features:
- **Intent Detection** - Pattern matching and confidence scoring
- **Context Injection** - System prompt modification
- **Multi-ability Support** - Multiple abilities working together

---

## 📁 Folder Structure

```
testing-framework/
│
├── src/
│   ├── index.ts                 # CLI entry point
│   │
│   ├── types/                   # Type definitions
│   │   ├── test-types.ts        # Test case types
│   │   └── vision-types.ts      # Vision tracking types
│   │
│   ├── categories/              # Test suites
│   │   ├── intent-detection.ts  # Intent detection tests
│   │   ├── context-injection.ts # Context injection tests
│   │   └── cookie-helper.ts     # Cookie helper tests
│   │
│   └── runners/                 # Test execution
│       ├── test-runner.ts       # Main test runner
│       └── vision-reporter.ts   # Vision progress tracking
│
├── utils/                       # Utilities
│   ├── sdk-client.ts            # OpenCode SDK wrapper
│   ├── log-parser.ts            # Parse ability-control logs
│   ├── assertions.ts            # Test assertions
│   └── helpers.ts               # Helper functions
│
├── fixtures/                    # Test data (future)
├── reports/                     # Generated reports
└── package.json                 # Dependencies
```

---

## 🚀 Quick Start

### Prerequisites

1. OpenCode server running on `http://localhost:4096`
2. Ability Control plugin installed
3. Node.js 18+

### Install

```bash
cd testing-framework
npm install
```

### Build

```bash
npm run build
```

### Run Tests

```bash
# Run all tests
npm test

# Run specific category
npm test -- --category intent-detection
npm test -- --category context-injection
npm test -- --category cookie-helper

# Run with vision report
npm test -- --vision

# Run in watch mode
npm run test:watch
```

---

## 📊 How It Works

### 1. Test Execution Flow

```
1. Create test session via SDK
   └─> TestSDKClient.createTestSession()

2. Send user prompt
   └─> TestSDKClient.sendPrompt()

3. Wait for plugin to process
   └─> Plugin detects intent, injects context

4. Parse logs
   └─> LogParser.analyzeSessionLog()

5. Run assertions
   └─> AbilityAssertions.assertAbilityDetected()

6. Report results
   └─> TestRunner.printSummary()
```

### 2. Log Analysis

Tests analyze `.tmp/ability-control/{sessionID}.log` files:

```
[2026-01-25T14:00:00.000Z] [INFO] 🎯 ABILITY DETECTED: explore-codebase
[2026-01-25T14:00:00.100Z] [INFO] 💉 Injecting ability context
[2026-01-25T14:00:00.200Z] [INFO] Available Tools: read, glob, grep
```

### 3. Assertions

```typescript
// Check ability was detected
AbilityAssertions.assertAbilityDetected(analysis, 'explore-codebase')

// Check context was injected
AbilityAssertions.assertContextInjected(analysis)

// Check log contains text
AbilityAssertions.assertLogContains(analysis, 'Available Tools')
```

---

## 🧪 Adding New Tests

### Step 1: Create Test Suite

```typescript
// src/categories/my-new-tests.ts
import type { TestSuite } from '../types/test-types.js'

export const myNewTestSuite: TestSuite = {
  category: 'my-new-category',
  description: 'Tests for my new feature',
  visionPillar: 'Pillar X: My Feature',
  tests: [
    {
      name: 'should detect my ability',
      userPrompt: 'trigger my ability',
      expectedAbility: 'my-ability',
      expectedConfidence: 0.8,
      category: 'intent-detection',
      assertions: {
        logContains: ['ABILITY DETECTED'],
        logNotContains: []
      }
    }
  ]
}
```

### Step 2: Register Test Suite

```typescript
// src/index.ts
import { myNewTestSuite } from './categories/my-new-tests.js'

const allSuites = [
  intentDetectionSuite,
  contextInjectionSuite,
  myNewTestSuite  // Add here
]
```

### Step 3: Run Tests

```bash
npm run build
npm test -- --category my-new-category
```

---

## 📈 Vision Progress

Track implementation progress against VISION.md:

```bash
npm test -- --vision
```

**Output:**
```
📊 VISION PROGRESS REPORT

Pillar 1: Intent Detection
  ✅ Pattern matching (10/10 tests passing)
  ✅ Confidence scoring (8/8 tests passing)

Pillar 2: Context Injection
  ✅ System prompt modification (8/8 tests passing)
  ✅ Tool availability (5/5 tests passing)

Overall Progress: 18.2% (2/11 features implemented)
```

---

## 🔧 Configuration

### SDK Connection

Default: `http://localhost:4096`

To change:
```typescript
// utils/sdk-client.ts
await this.client.initialize({
  serverUrl: "http://localhost:YOUR_PORT"
})
```

### Test Timeouts

```typescript
// src/runners/test-runner.ts
await sleep(1000)  // Wait for plugin processing
```

### Log Location

```typescript
// utils/log-parser.ts
const logPath = join(projectDir, '.tmp', 'ability-control', `${sessionID}.log`)
```

---

## 🐛 Troubleshooting

### Tests Fail: "OpenCode server is not healthy"

**Solution:** Start OpenCode server first
```bash
# In separate terminal
opencode server start
```

### Tests Fail: "Failed to read log file"

**Solution:** Check plugin is installed and active
```bash
ls .tmp/ability-control/
# Should show .log files
```

### No Abilities Detected

**Solution:** Check ability definitions exist
```bash
ls ability-control/abilities/
# Should show .ability.yaml files
```

---

## 📚 Architecture

See `.opencode/context/core/standards/testing-framework-architecture.md` for:
- Code organization principles
- Where to put new functions
- How to extend the framework
- Best practices and anti-patterns

---

## 🎯 Test Categories

### Intent Detection
Tests that abilities are detected from user prompts:
- Exact keyword matches
- Variant phrases
- Confidence scoring
- No false positives

### Context Injection
Tests that context is properly injected:
- System prompt contains ability context
- Tools are mentioned
- Constraints are mentioned
- Hints are mentioned

### Cookie Helper
Tests for cookie/baking ability:
- Detects cookie-related prompts
- Provides baking tips
- Suggests recipes

---

## 📝 Example Test Output

```
🧪 Running Vision-Aligned Tests

============================================================

📦 Tests for automatic intent detection via pattern matching
   Pillar 1: Automatic Intent Detection

   ✅ explore-codebase-exact-match (1.2s)
   ✅ explore-codebase-variant-walk (1.1s)
   ✅ explore-codebase-variant-show (1.0s)
   ✅ cookie-helper-exact-match (0.9s)

============================================================
📊 TEST RESULTS SUMMARY
============================================================

📦 By Category:
   ✅ intent-detection: 10/10 passed (12.3s)
   ✅ context-injection: 8/8 passed (9.1s)

📈 Overall:
   ✅ Total: 18/18 passed (21.4s)

============================================================
```

---

## 🔗 Related Files

- `../VISION.md` - Plugin vision and roadmap
- `../ability-control/abilities/*.ability.yaml` - Ability definitions
- `.opencode/context/core/standards/testing-framework-architecture.md` - Architecture guide

---

**Version:** 0.1.0  
**Last Updated:** 2026-01-25
