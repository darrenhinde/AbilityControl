#!/usr/bin/env node

/**
 * Test Real Log Files
 * Tests the log parser with actual log files from .tmp/ability-control/
 */

import { LogParser } from './dist/utils/log-parser.js'
import { colorize } from './dist/utils/helpers.js'
import { readFile } from 'fs/promises'
import { join } from 'path'

console.log(colorize('\n📝 Testing Real Log Files\n', 'cyan'))
console.log('='.repeat(60))

async function testRealLogs() {
  const parser = new LogParser()
  // Go up two levels: testing-framework -> ability-control -> root
  const projectDir = join(process.cwd(), '..', '..')
  
  // Use the most recent log file
  const logFile = '2026-01-25T02-51-26-107Z.log'
  const logPath = join(projectDir, '.tmp', 'ability-control', logFile)
  
  console.log(`\n📂 Reading log file: ${logFile}`)
  
  try {
    const content = await readFile(logPath, 'utf-8')
    console.log(colorize(`   ✅ Log file read (${content.length} bytes)`, 'green'))
    
    // Parse log file
    console.log('\n🔍 Parsing log entries...')
    const entries = parser.parseLogFile(content)
    console.log(colorize(`   ✅ Parsed ${entries.length} log entries`, 'green'))
    
    // Analyze logs
    console.log('\n📊 Analyzing logs...')
    const analysis = parser.analyzeLogEntries(entries)
    
    console.log(colorize('\n📈 Analysis Results:', 'cyan'))
    console.log('   Detected Ability:', colorize(analysis.detectedAbility || 'None', analysis.detectedAbility ? 'green' : 'yellow'))
    console.log('   Confidence:', colorize(`${(analysis.confidence * 100).toFixed(0)}%`, 'green'))
    console.log('   Context Injected:', colorize(analysis.contextInjected ? 'Yes' : 'No', analysis.contextInjected ? 'green' : 'yellow'))
    console.log('   Total Events:', analysis.events.length)
    console.log('   Errors:', analysis.errors.length)
    
    // Find ability detection entries
    console.log(colorize('\n🎯 Ability Detection Events:', 'cyan'))
    const detectionEntries = entries.filter(e => 
      e.message.includes('ABILITY DETECTED') || e.message.includes('🎯')
    )
    
    if (detectionEntries.length > 0) {
      detectionEntries.slice(0, 5).forEach(entry => {
        console.log(`   [${entry.timestamp}] ${entry.message}`)
        if (entry.data) {
          console.log('   Data:', JSON.stringify(entry.data, null, 2))
        }
      })
      console.log(colorize(`\n   Found ${detectionEntries.length} ability detection(s)`, 'green'))
    } else {
      console.log(colorize('   No ability detections found', 'yellow'))
    }
    
    // Find context injection entries
    console.log(colorize('\n💉 Context Injection Events:', 'cyan'))
    const injectionEntries = entries.filter(e => 
      e.message.includes('Injecting ability context') || 
      e.message.includes('context injected')
    )
    
    if (injectionEntries.length > 0) {
      injectionEntries.slice(0, 3).forEach(entry => {
        console.log(`   [${entry.timestamp}] ${entry.message}`)
      })
      console.log(colorize(`\n   Found ${injectionEntries.length} context injection(s)`, 'green'))
    } else {
      console.log(colorize('   No context injections found', 'yellow'))
    }
    
    // Test specific assertions
    console.log(colorize('\n✅ Testing Assertions:', 'cyan'))
    
    const tests = [
      {
        name: 'Log contains ability detection',
        pass: parser.logContains(entries, 'ABILITY DETECTED')
      },
      {
        name: 'Log contains context injection',
        pass: parser.logContains(entries, 'Injecting ability context')
      },
      {
        name: 'Ability was detected',
        pass: analysis.detectedAbility !== null
      },
      {
        name: 'Confidence is reasonable',
        pass: analysis.confidence > 0 && analysis.confidence <= 1
      }
    ]
    
    tests.forEach(test => {
      const icon = test.pass ? '✅' : '❌'
      const color = test.pass ? 'green' : 'red'
      console.log(`   ${icon} ${colorize(test.name, color)}`)
    })
    
    const allPassed = tests.every(t => t.pass)
    
    console.log('\n' + '='.repeat(60))
    if (allPassed) {
      console.log(colorize('\n🎉 ALL TESTS PASSED!', 'green'))
      console.log(colorize('   The log parser works with real log files!\n', 'green'))
      return true
    } else {
      console.log(colorize('\n⚠️  SOME TESTS FAILED', 'yellow'))
      console.log(colorize('   Check the results above.\n', 'yellow'))
      return false
    }
    
  } catch (error) {
    console.log(colorize('\n❌ Error reading log file:', 'red'))
    console.log('   ', error.message)
    return false
  }
}

testRealLogs()
  .then(success => {
    process.exit(success ? 0 : 1)
  })
  .catch(error => {
    console.log(colorize('\n💥 Fatal error:', 'red'), error.message)
    process.exit(1)
  })
