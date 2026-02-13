#!/usr/bin/env bun

/**
 * Test script to verify context files load from correct directories
 */

import { join } from "path"
import { AbilityLoader } from "./packages/plugin/src/ability-loader"
import { ContextFileLoader } from "./packages/plugin/src/context-file-loader"

async function testContextFiles() {
  console.log("🧪 Testing Context File Loading\n")
  
  const loader = new AbilityLoader()
  const fileLoader = new ContextFileLoader()
  
  // Load custom abilities
  const customDir = join(process.cwd(), ".opencode/ability-control/abilities")
  console.log("📂 Loading abilities from:", customDir)
  
  const abilities = await loader.loadAbilities(customDir)
  console.log(`✅ Loaded ${abilities.length} abilities\n`)
  
  // Find abilities with context files
  for (const ability of abilities) {
    if (ability.context?.files && ability.context.files.length > 0) {
      console.log(`📄 Ability: ${ability.name}`)
      console.log(`   Source Dir: ${ability._sourceDir}`)
      console.log(`   Context Files: ${ability.context.files.length}`)
      
      // Try to load context files
      const loadedFiles = await fileLoader.loadContextFiles(
        ability.context.files,
        ability._sourceDir || customDir
      )
      
      for (const loaded of loadedFiles) {
        if (loaded.loaded) {
          console.log(`   ✅ ${loaded.file.path} (${loaded.tokens} tokens)`)
          console.log(`      Preview: ${loaded.content.substring(0, 100)}...`)
        } else {
          console.log(`   ❌ ${loaded.file.path}`)
          console.log(`      Error: ${loaded.error}`)
        }
      }
      console.log()
    }
  }
  
  console.log("✨ Test complete!")
}

testContextFiles().catch(console.error)
