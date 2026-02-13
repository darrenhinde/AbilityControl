#!/usr/bin/env node

/**
 * Live Test: Cookie Helper Ability
 * Tests the actual cookie-helper ability with the live OpenCode server
 */

import { TestSDKClient } from './dist/utils/sdk-client.js'
import { LogParser } from './dist/utils/log-parser.js'
import { colorize } from './dist/utils/helpers.js'
import { join } from 'path'

console.log(colorize('\n🍪 Testing Cookie Helper Ability\n', 'cyan'))
console.log('='.repeat(60))

async function testCookieAbility() {
  const client = new TestSDKClient()
  const parser = new LogParser()
  
  try {
    // Initialize SDK client
    console.log('\n1️⃣  Initializing SDK client...')
    await client.initialize({ serverUrl: 'http://localhost:4096' })
    
    const healthy = await client.checkHealth()
    if (!healthy) {
      throw new Error('OpenCode server is not healthy')
    }
    console.log(colorize('   ✅ Connected to OpenCode server', 'green'))
    
    // Create test session
    console.log('\n2️⃣  Creating test session...')
    const session = await client.createTestSession({
      title: 'Cookie Ability Test'
    })
    console.log(colorize(`   ✅ Session created: ${session.id}`, 'green'))
    
    // Send prompt that should trigger cookie ability
    console.log('\n3️⃣  Sending prompt: "I want to bake cookies"')
    await client.sendPrompt(session.id, {
      text: 'I want to bake cookies',
      noReply: true
    })
    console.log(colorize('   ✅ Prompt sent', 'green'))
    
    // Wait for plugin to process
    console.log('\n4️⃣  Waiting for plugin to process...')
    await new Promise(resolve => setTimeout(resolve, 2000))
    console.log(colorize('   ✅ Processing complete', 'green'))
    
    // Read and analyze logs
    console.log('\n5️⃣  Reading logs...')
    const projectDir = join(process.cwd(), '..')
    const logPath = join(projectDir, '.tmp', 'ability-control', `${session.id}.log`)
    
    try {
      const analysis = await parser.analyzeSessionLog(projectDir, session.id)
      
      console.log(colorize('\n📊 Log Analysis Results:', 'cyan'))
      console.log('   Detected Ability:', analysis.detectedAbility || 'None')
      console.log('   Confidence:', analysis.confidence)
      console.log('   Context Injected:', analysis.contextInjected)
      console.log('   Errors:', analysis.errors.length)
      
      // Check if cookie-helper was detected
      if (analysis.detectedAbility === 'cookie-helper') {
        console.log(colorize('\n✅ SUCCESS: Cookie ability detected!', 'green'))
        console.log(colorize(`   Confidence: ${(analysis.confidence * 100).toFixed(0)}%`, 'green'))
        
        if (analysis.contextInjected) {
          console.log(colorize('   ✅ Context was injected', 'green'))
        } else {
          console.log(colorize('   ⚠️  Context was NOT injected', 'yellow'))
        }
        
        return true
      } else {
        console.log(colorize('\n❌ FAILED: Cookie ability not detected', 'red'))
        console.log('   Expected: cookie-helper')
        console.log('   Got:', analysis.detectedAbility || 'null')
        
        // Show raw log entries for debugging
        console.log(colorize('\n📝 Raw Log Entries:', 'yellow'))
        analysis.rawEntries.slice(0, 10).forEach(entry => {
          console.log(`   [${entry.level}] ${entry.message}`)
        })
        
        return false
      }
      
    } catch (error) {
      console.log(colorize(`\n⚠️  Could not read log file: ${logPath}`, 'yellow'))
      console.log(colorize('   This might mean the plugin is not active', 'yellow'))
      console.log('   Error:', error.message)
      return false
    }
    
  } catch (error) {
    console.log(colorize('\n❌ Test failed with error:', 'red'))
    console.log('   ', error.message)
    return false
    
  } finally {
    // Cleanup
    console.log('\n6️⃣  Cleaning up...')
    await client.close()
    console.log(colorize('   ✅ Cleanup complete', 'green'))
  }
}

// Run test
console.log('\n🚀 Starting live test...\n')

testCookieAbility()
  .then(success => {
    console.log('\n' + '='.repeat(60))
    if (success) {
      console.log(colorize('\n🎉 LIVE TEST PASSED!', 'green'))
      console.log(colorize('   The cookie-helper ability is working correctly.\n', 'green'))
      process.exit(0)
    } else {
      console.log(colorize('\n❌ LIVE TEST FAILED', 'red'))
      console.log(colorize('   Check the output above for details.\n', 'red'))
      process.exit(1)
    }
  })
  .catch(error => {
    console.log('\n' + '='.repeat(60))
    console.log(colorize('\n💥 FATAL ERROR:', 'red'))
    console.log('   ', error.message)
    console.log('\n')
    process.exit(1)
  })
