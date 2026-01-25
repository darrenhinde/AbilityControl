/**
 * Intent Detection Strategy
 * 
 * Test strategy for intent detection tests (Vision Pillar 1).
 */

import type { 
  TestStrategy, 
  AnyTest, 
  IntentDetectionTest,
  AssertionResult,
  AssertionFailure
} from '../../../core/types/test.types.js'
import type { LogAnalysis } from '../../../core/types/log.types.js'

/**
 * Intent detection test strategy
 */
export const intentDetectionStrategy: TestStrategy = {
  async assert(test: AnyTest, analysis: unknown): Promise<AssertionResult> {
    const intentTest = test as IntentDetectionTest
    const logAnalysis = analysis as LogAnalysis
    const failures: AssertionFailure[] = []
    
    // Check if ability was detected
    if (intentTest.expectedAbility) {
      if (logAnalysis.detectedAbility !== intentTest.expectedAbility) {
        failures.push({
          message: 'Ability detection mismatch',
          expected: intentTest.expectedAbility,
          actual: logAnalysis.detectedAbility
        })
      }
      
      // Check confidence
      if (logAnalysis.confidence < intentTest.expectedConfidence) {
        failures.push({
          message: 'Confidence too low',
          expected: intentTest.expectedConfidence,
          actual: logAnalysis.confidence
        })
      }
    } else {
      // Expect no ability detected
      if (logAnalysis.detectedAbility !== null) {
        failures.push({
          message: 'Expected no ability detection',
          expected: null,
          actual: logAnalysis.detectedAbility
        })
      }
    }
    
    // Check log contains
    for (const text of intentTest.assertions.logContains) {
      const found = logAnalysis.rawEntries.some(entry => 
        entry.message.includes(text)
      )
      if (!found) {
        failures.push({
          message: `Log should contain: "${text}"`,
          expected: text,
          actual: 'not found'
        })
      }
    }
    
    // Check log not contains
    if (intentTest.assertions.logNotContains) {
      for (const text of intentTest.assertions.logNotContains) {
        const found = logAnalysis.rawEntries.some(entry => 
          entry.message.includes(text)
        )
        if (found) {
          failures.push({
            message: `Log should not contain: "${text}"`,
            expected: 'not present',
            actual: 'found'
          })
        }
      }
    }
    
    return {
      passed: failures.length === 0,
      failures
    }
  }
}
