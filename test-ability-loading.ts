#!/usr/bin/env bun

/**
 * Test script to verify custom abilities load correctly
 */

import { join } from "path"
import { AbilityLoader } from "./packages/plugin/src/ability-loader"
import { ConfigLoader } from "./packages/plugin/src/config-loader"
import { PatternMatcher } from "./packages/plugin/src/pattern-matcher"

async function testAbilityLoading() {
  console.log("🧪 Testing Ability Loading\n")
  
  const loader = new AbilityLoader()
  const configLoader = new ConfigLoader()
  const matcher = new PatternMatcher()
  
  // Simulate OpenCode plugin context
  const opencodeDir = join(process.cwd(), ".opencode")
  
  console.log("📂 OpenCode directory:", opencodeDir)
  
  // Load configuration
  console.log("\n1️⃣ Loading configuration...")
  const config = await configLoader.loadConfig(process.cwd())
  console.log("✅ Config loaded:", {
    builtInAbilities: config.builtInAbilities,
    abilityDirectories: config.abilityDirectories
  })
  
  // Load built-in abilities
  console.log("\n2️⃣ Loading built-in abilities...")
  const builtInDir = join(process.cwd(), "packages/plugin/abilities")
  const builtInAbilities = await loader.loadAbilities(builtInDir)
  console.log(`✅ Loaded ${builtInAbilities.length} built-in abilities:`)
  builtInAbilities.forEach(a => console.log(`   - ${a.name}: ${a.description}`))
  
  // Filter built-in abilities based on config
  const enabledBuiltIn = loader.filterAbilities(
    builtInAbilities,
    config.builtInAbilities || {}
  )
  console.log(`✅ Enabled ${enabledBuiltIn.length} built-in abilities`)
  
  // Load custom abilities
  console.log("\n3️⃣ Loading custom abilities...")
  const abilityDirs = configLoader.getAbilityDirectories(config, opencodeDir)
  console.log("📂 Ability directories:", abilityDirs)
  
  const customAbilities = await loader.loadAbilitiesFromDirectories(abilityDirs)
  console.log(`✅ Loaded ${customAbilities.length} custom abilities:`)
  customAbilities.forEach(a => console.log(`   - ${a.name}: ${a.description}`))
  
  // Merge abilities
  console.log("\n4️⃣ Merging abilities...")
  const abilityMap = new Map()
  
  // Add built-in first
  for (const ability of enabledBuiltIn) {
    abilityMap.set(ability.name, ability)
  }
  
  // Add custom (overrides built-in)
  for (const ability of customAbilities) {
    abilityMap.set(ability.name, ability)
  }
  
  const allAbilities = Array.from(abilityMap.values())
  console.log(`✅ Total abilities: ${allAbilities.length}`)
  
  // Test pattern matching
  console.log("\n5️⃣ Testing pattern matching...")
  
  const testCases = [
    { message: "review this code", expected: "code-review" },
    { message: "create a new branch", expected: "git-workflow" },
    { message: "debug this issue", expected: "debug-helper" },
    { message: "refactor this code", expected: "refactor-assistant" },
    { message: "write a test", expected: "testing-assistant" },
    { message: "verify custom ability loading", expected: "test-custom" },
    { message: "I want to bake cookies", expected: "cookie-helper" },
    { message: "explore the codebase", expected: "explore-codebase" }
  ]
  
  let passed = 0
  let failed = 0
  
  for (const testCase of testCases) {
    const detection = matcher.detectTrigger(testCase.message, allAbilities)
    
    if (detection.matched && detection.ability?.name === testCase.expected) {
      console.log(`✅ "${testCase.message}" → ${detection.ability.name} (${Math.round(detection.confidence * 100)}%)`)
      passed++
    } else {
      console.log(`❌ "${testCase.message}" → Expected: ${testCase.expected}, Got: ${detection.ability?.name || 'none'}`)
      failed++
    }
  }
  
  console.log(`\n📊 Test Results: ${passed} passed, ${failed} failed`)
  
  // Test context file loading
  console.log("\n6️⃣ Testing context file loading...")
  const testingAbility = allAbilities.find(a => a.name === "testing-assistant")
  
  if (testingAbility?.context?.files) {
    console.log(`✅ Found ability with context files: ${testingAbility.name}`)
    console.log(`   Files to load: ${testingAbility.context.files.length}`)
    testingAbility.context.files.forEach(f => {
      console.log(`   - ${f.path}: ${f.description}`)
    })
  }
  
  console.log("\n✨ Test complete!")
}

// Run tests
testAbilityLoading().catch(console.error)
