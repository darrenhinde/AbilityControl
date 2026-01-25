/**
 * Custom Test Assertions
 * 
 * Assertion utilities for validating test expectations
 */

import type { LogAnalysis } from './log-parser.js'
import type { AnyTest } from '../src/types/test-types.js'

export class AssertionError extends Error {
  constructor(message: string, public expected?: any, public actual?: any) {
    super(message)
    this.name = 'AssertionError'
  }
}

export class AbilityAssertions {
  /**
   * Assert that an ability was detected
   */
  static assertAbilityDetected(
    analysis: LogAnalysis,
    expectedAbility: string,
    minConfidence: number = 0.7
  ): void {
    if (analysis.detectedAbility !== expectedAbility) {
      throw new AssertionError(
        `Expected ability "${expectedAbility}" but got "${analysis.detectedAbility}"`,
        expectedAbility,
        analysis.detectedAbility
      )
    }
    
    if (analysis.confidence < minConfidence) {
      throw new AssertionError(
        `Confidence ${analysis.confidence} below threshold ${minConfidence}`,
        `>= ${minConfidence}`,
        analysis.confidence
      )
    }
  }
  
  /**
   * Assert that no ability was detected
   */
  static assertNoAbilityDetected(analysis: LogAnalysis): void {
    if (analysis.detectedAbility !== null) {
      throw new AssertionError(
        `Expected no ability but detected "${analysis.detectedAbility}"`,
        null,
        analysis.detectedAbility
      )
    }
  }
  
  /**
   * Assert that context was injected
   */
  static assertContextInjected(analysis: LogAnalysis): void {
    if (!analysis.contextInjected) {
      throw new AssertionError(
        'Expected context to be injected but it was not',
        true,
        false
      )
    }
  }
  
  /**
   * Assert that context was NOT injected
   */
  static assertContextNotInjected(analysis: LogAnalysis): void {
    if (analysis.contextInjected) {
      throw new AssertionError(
        'Expected context NOT to be injected but it was',
        false,
        true
      )
    }
  }
  
  /**
   * Assert that log contains specific text
   */
  static assertLogContains(analysis: LogAnalysis, text: string): void {
    const found = analysis.rawEntries.some(entry => entry.message.includes(text))
    if (!found) {
      throw new AssertionError(
        `Expected log to contain "${text}" but it was not found`,
        text,
        'not found'
      )
    }
  }
  
  /**
   * Assert that log does NOT contain specific text
   */
  static assertLogNotContains(analysis: LogAnalysis, text: string): void {
    const found = analysis.rawEntries.some(entry => entry.message.includes(text))
    if (found) {
      throw new AssertionError(
        `Expected log NOT to contain "${text}" but it was found`,
        'not found',
        text
      )
    }
  }
  
  /**
   * Assert that all expected texts are in log
   */
  static assertLogContainsAll(analysis: LogAnalysis, texts: string[]): void {
    for (const text of texts) {
      this.assertLogContains(analysis, text)
    }
  }
  
  /**
   * Assert that tools are mentioned in context
   */
  static assertToolsMentioned(analysis: LogAnalysis, expectedTools: string[]): void {
    for (const tool of expectedTools) {
      if (!analysis.toolsMentioned.includes(tool)) {
        throw new AssertionError(
          `Expected tool "${tool}" to be mentioned but it was not`,
          expectedTools,
          analysis.toolsMentioned
        )
      }
    }
  }
  
  /**
   * Assert that constraints are mentioned in context
   */
  static assertConstraintsMentioned(analysis: LogAnalysis, expectedConstraints: string[]): void {
    for (const constraint of expectedConstraints) {
      const found = analysis.constraintsMentioned.some(c => c.includes(constraint))
      if (!found) {
        throw new AssertionError(
          `Expected constraint "${constraint}" to be mentioned but it was not`,
          expectedConstraints,
          analysis.constraintsMentioned
        )
      }
    }
  }
  
  /**
   * Assert that hints are mentioned in context
   */
  static assertHintsMentioned(analysis: LogAnalysis, expectedHints: string[]): void {
    for (const hint of expectedHints) {
      const found = analysis.hintsMentioned.some(h => h.includes(hint))
      if (!found) {
        throw new AssertionError(
          `Expected hint "${hint}" to be mentioned but it was not`,
          expectedHints,
          analysis.hintsMentioned
        )
      }
    }
  }
  
  /**
   * Assert no errors in log
   */
  static assertNoErrors(analysis: LogAnalysis): void {
    if (analysis.errors.length > 0) {
      throw new AssertionError(
        `Expected no errors but found ${analysis.errors.length}`,
        [],
        analysis.errors
      )
    }
  }
  
  /**
   * Generic assertion helper
   */
  static assert(condition: boolean, message: string, expected?: any, actual?: any): void {
    if (!condition) {
      throw new AssertionError(message, expected, actual)
    }
  }
  
  /**
   * Assert equality
   */
  static assertEqual<T>(actual: T, expected: T, message?: string): void {
    if (actual !== expected) {
      throw new AssertionError(
        message || `Expected ${expected} but got ${actual}`,
        expected,
        actual
      )
    }
  }
  
  /**
   * Assert deep equality for objects
   */
  static assertDeepEqual(actual: any, expected: any, message?: string): void {
    const actualStr = JSON.stringify(actual)
    const expectedStr = JSON.stringify(expected)
    
    if (actualStr !== expectedStr) {
      throw new AssertionError(
        message || 'Objects are not deeply equal',
        expected,
        actual
      )
    }
  }
}
