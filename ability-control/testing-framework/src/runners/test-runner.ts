/**
 * Main Test Runner
 * 
 * Executes vision-aligned tests and generates reports
 */

import type { AnyTest, TestResult, CategoryResult, TestRunResult, TestSuite } from '../types/test-types.js'
import type { IntentDetectionTest, ContextInjectionTest } from '../types/test-types.js'
import { LogParser } from '../../utils/log-parser.js'
import { AbilityAssertions } from '../../utils/assertions.js'
import { TestSDKClient } from '../../utils/sdk-client.js'
import { sleep, formatDuration, colorize } from '../../utils/helpers.js'
import { join } from 'path'

export interface TestRunnerOptions {
  projectDir: string
  category?: string
  testName?: string
  verbose?: boolean
  cleanup?: boolean
  debug?: boolean
}

export class TestRunner {
  private client: TestSDKClient
  private parser: LogParser
  private options: TestRunnerOptions
  
  constructor(options: TestRunnerOptions) {
    this.client = new TestSDKClient()
    this.parser = new LogParser()
    this.options = options
  }
  
  /**
   * Initialize test runner
   */
  async initialize(): Promise<void> {
    await this.client.initialize({ serverUrl: "http://localhost:4096" })
    
    // Check server health
    const healthy = await this.client.checkHealth()
    if (!healthy) {
      throw new Error('OpenCode server is not healthy. Please start the server first.')
    }
    
    this.client.setCleanupEnabled(this.options.cleanup ?? true)
    
    if (this.options.verbose) {
      console.log('✅ Test runner initialized')
      console.log(`📁 Project directory: ${this.options.projectDir}`)
    }
  }
  
  /**
   * Run all test suites
   */
  async runAllSuites(suites: TestSuite[]): Promise<TestRunResult> {
    const startTime = Date.now()
    const results: TestRunResult = {
      byCategory: new Map(),
      total: {
        passed: 0,
        failed: 0,
        total: 0,
        duration: 0
      },
      timestamp: new Date().toISOString()
    }
    
    // Filter suites by category if specified
    const suitesToRun = this.options.category
      ? suites.filter(s => s.category === this.options.category)
      : suites
    
    if (suitesToRun.length === 0) {
      console.log(colorize(`⚠️  No test suites found for category: ${this.options.category}`, 'yellow'))
      return results
    }
    
    console.log(colorize('\n🧪 Running Vision-Aligned Tests\n', 'cyan'))
    console.log('='.repeat(60))
    
    for (const suite of suitesToRun) {
      const categoryResult = await this.runSuite(suite)
      results.byCategory.set(suite.category, categoryResult)
      
      results.total.passed += categoryResult.passed
      results.total.failed += categoryResult.failed
      results.total.total += categoryResult.total
    }
    
    results.total.duration = Date.now() - startTime
    
    return results
  }
  
  /**
   * Run a single test suite
   */
  private async runSuite(suite: TestSuite): Promise<CategoryResult> {
    const startTime = Date.now()
    const result: CategoryResult = {
      category: suite.category,
      passed: 0,
      failed: 0,
      total: suite.tests.length,
      duration: 0,
      tests: []
    }
    
    console.log(colorize(`\n📦 ${suite.description}`, 'bright'))
    if (suite.visionPillar) {
      console.log(colorize(`   ${suite.visionPillar}`, 'dim'))
    }
    console.log()
    
    // Filter tests by name if specified
    const testsToRun = this.options.testName
      ? suite.tests.filter(t => t.name === this.options.testName)
      : suite.tests
    
    for (const test of testsToRun) {
      const testResult = await this.runTest(test)
      result.tests.push(testResult)
      
      if (testResult.passed) {
        result.passed++
      } else {
        result.failed++
      }
    }
    
    result.duration = Date.now() - startTime
    
    return result
  }
  
  /**
   * Run a single test
   */
  private async runTest(test: AnyTest): Promise<TestResult> {
    const startTime = Date.now()
    
    try {
      // Create test session
      const session = await this.client.createTestSession({
        title: test.name
      })
      
      if (this.options.verbose) {
        console.log(colorize(`   Running: ${test.name}`, 'dim'))
        console.log(colorize(`   Session: ${session.id}`, 'dim'))
      }
      
      // Send prompt
      await this.client.sendPrompt(session.id, {
        text: test.userPrompt,
        noReply: true
      })
      
      // Wait for plugin to process
      await sleep(1000)
      
      // Analyze logs
      const analysis = await this.parser.analyzeSessionLog(
        this.options.projectDir,
        session.id
      )
      
      // Run assertions based on test type
      await this.runAssertions(test, analysis)
      
      const duration = Date.now() - startTime
      
      console.log(colorize(`   ✅ ${test.name} (${formatDuration(duration)})`, 'green'))
      
      return {
        test,
        passed: true,
        duration,
        sessionId: session.id,
        logPath: join(this.options.projectDir, '.tmp', 'ability-control', `${session.id}.log`)
      }
      
    } catch (error) {
      const duration = Date.now() - startTime
      
      console.log(colorize(`   ❌ ${test.name} (${formatDuration(duration)})`, 'red'))
      if (this.options.verbose && error instanceof Error) {
        console.log(colorize(`      ${error.message}`, 'red'))
      }
      
      return {
        test,
        passed: false,
        error: error as Error,
        duration
      }
    }
  }
  
  /**
   * Run assertions for a test
   */
  private async runAssertions(test: AnyTest, analysis: any): Promise<void> {
    switch (test.category) {
      case 'intent-detection':
        await this.runIntentDetectionAssertions(test as IntentDetectionTest, analysis)
        break
      case 'context-injection':
        await this.runContextInjectionAssertions(test as ContextInjectionTest, analysis)
        break
      default:
        throw new Error(`Unknown test category: ${test.category}`)
    }
  }
  
  /**
   * Run intent detection assertions
   */
  private async runIntentDetectionAssertions(
    test: IntentDetectionTest,
    analysis: any
  ): Promise<void> {
    const { assertions } = test
    
    // Check detection event
    if (test.expectedAbility) {
      AbilityAssertions.assertAbilityDetected(
        analysis,
        test.expectedAbility,
        test.expectedConfidence
      )
    } else {
      AbilityAssertions.assertNoAbilityDetected(analysis)
    }
    
    // Check log contains
    for (const text of assertions.logContains) {
      AbilityAssertions.assertLogContains(analysis, text)
    }
    
    // Check log not contains
    if (assertions.logNotContains) {
      for (const text of assertions.logNotContains) {
        AbilityAssertions.assertLogNotContains(analysis, text)
      }
    }
  }
  
  /**
   * Run context injection assertions
   */
  private async runContextInjectionAssertions(
    test: ContextInjectionTest,
    analysis: any
  ): Promise<void> {
    const { assertions } = test
    
    // Check context injection
    if (assertions.contextInjected) {
      AbilityAssertions.assertContextInjected(analysis)
    } else {
      AbilityAssertions.assertContextNotInjected(analysis)
    }
    
    // Check system prompt contains
    for (const text of assertions.systemPromptContains) {
      AbilityAssertions.assertLogContains(analysis, text)
    }
    
    // Check log contains
    for (const text of assertions.logContains) {
      AbilityAssertions.assertLogContains(analysis, text)
    }
    
    // Check log not contains
    if (assertions.logNotContains) {
      for (const text of assertions.logNotContains) {
        AbilityAssertions.assertLogNotContains(analysis, text)
      }
    }
  }
  
  /**
   * Cleanup and close
   */
  async cleanup(): Promise<void> {
    await this.client.close()
  }
  
  /**
   * Print test results summary
   */
  printSummary(results: TestRunResult): void {
    console.log('\n' + '='.repeat(60))
    console.log(colorize('📊 TEST RESULTS SUMMARY', 'bright'))
    console.log('='.repeat(60))
    
    // By category
    console.log(colorize('\n📦 By Category:', 'cyan'))
    for (const [category, result] of results.byCategory) {
      const status = result.failed === 0 ? '✅' : '❌'
      const color = result.failed === 0 ? 'green' : 'red'
      console.log(
        `   ${status} ${category}: ` +
        colorize(`${result.passed}/${result.total} passed`, color) +
        ` (${formatDuration(result.duration)})`
      )
    }
    
    // Overall
    console.log(colorize('\n📈 Overall:', 'cyan'))
    const overallStatus = results.total.failed === 0 ? '✅' : '❌'
    const overallColor = results.total.failed === 0 ? 'green' : 'red'
    console.log(
      `   ${overallStatus} Total: ` +
      colorize(`${results.total.passed}/${results.total.total} passed`, overallColor) +
      ` (${formatDuration(results.total.duration)})`
    )
    
    if (results.total.failed > 0) {
      console.log(colorize(`\n   ${results.total.failed} test(s) failed`, 'red'))
    }
    
    console.log('\n' + '='.repeat(60) + '\n')
  }
}
