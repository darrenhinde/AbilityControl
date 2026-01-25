/**
 * Context Injection Strategy
 * 
 * Test strategy for context injection tests (Vision Pillar 2).
 */

import type { 
  TestStrategy, 
  AnyTest, 
  ContextInjectionTest,
  AssertionResult,
  AssertionFailure
} from '../../../core/types/test.types.js'
import type { LogAnalysis } from '../../../core/types/log.types.js'

/**
 * Context injection test strategy
 */
export const contextInjectionStrategy: TestStrategy = {
  async assert(test: AnyTest, analysis: unknown): Promise<AssertionResult> {
    const contextTest = test as ContextInjectionTest
    const logAnalysis = analysis as LogAnalysis
    const failures: AssertionFailure[] = []
    
    // Check if context was injected
    if (contextTest.assertions.contextInjected) {
      if (!logAnalysis.contextInjected) {
        failures.push({
          message: 'Context should have been injected',
          expected: true,
          actual: false
        })
      }
    } else {
      if (logAnalysis.contextInjected) {
        failures.push({
          message: 'Context should not have been injected',
          expected: false,
          actual: true
        })
      }
    }
    
    // Check system prompt contains
    for (const text of contextTest.assertions.systemPromptContains) {
      const found = logAnalysis.rawEntries.some(entry => 
        entry.message.includes(text)
      )
      if (!found) {
        failures.push({
          message: `System prompt should contain: "${text}"`,
          expected: text,
          actual: 'not found'
        })
      }
    }
    
    // Check log contains
    for (const text of contextTest.assertions.logContains) {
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
    if (contextTest.assertions.logNotContains) {
      for (const text of contextTest.assertions.logNotContains) {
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
    
    // Check context sections
    const sections = contextTest.assertions.contextSections
    
    if (sections.hints) {
      if (logAnalysis.hintsMentioned.length === 0) {
        failures.push({
          message: 'Hints should be present in context',
          expected: 'hints present',
          actual: 'no hints found'
        })
      }
    }
    
    if (sections.tools) {
      if (logAnalysis.toolsMentioned.length === 0) {
        failures.push({
          message: 'Tools should be present in context',
          expected: 'tools present',
          actual: 'no tools found'
        })
      }
    }
    
    if (sections.constraints) {
      if (logAnalysis.constraintsMentioned.length === 0) {
        failures.push({
          message: 'Constraints should be present in context',
          expected: 'constraints present',
          actual: 'no constraints found'
        })
      }
    }
    
    return {
      passed: failures.length === 0,
      failures
    }
  }
}
