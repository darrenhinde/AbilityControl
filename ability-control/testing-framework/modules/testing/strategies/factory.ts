/**
 * Strategy Factory
 * 
 * Factory for getting test strategies by category.
 * 
 * REPLACES: Switch statement in test-runner.ts (lines 207-216)
 * 
 * BENEFITS:
 * - Easy to add new test categories (just add to map)
 * - No need to modify existing code
 * - Follows Open/Closed Principle
 */

import type { TestStrategy } from '../../../core/types/test.types.js'
import { intentDetectionStrategy } from './intent-detection.js'
import { contextInjectionStrategy } from './context-injection.js'

/**
 * Registry of test strategies by category
 * 
 * To add a new test category:
 * 1. Create strategy file (e.g., multi-turn-guidance.ts)
 * 2. Import strategy
 * 3. Add to this map
 * 
 * No other code changes needed!
 */
const strategies: Record<string, TestStrategy> = {
  'intent-detection': intentDetectionStrategy,
  'context-injection': contextInjectionStrategy,
  
  // Cookie helper uses intent detection strategy
  'cookie-helper': intentDetectionStrategy,
  
  // Future strategies (add as implemented):
  // 'validated-inputs': validatedInputsStrategy,
  // 'conditional-context': conditionalContextStrategy,
  // 'multi-turn-guidance': multiTurnGuidanceStrategy,
  // 'handler-execution': handlerExecutionStrategy,
  // 'safety': safetyStrategy,
  // 'output-schema': outputSchemaStrategy,
}

/**
 * Get test strategy for a category
 * 
 * @param category - Test category
 * @returns Test strategy
 * @throws Error if category is unknown
 */
export function getStrategy(category: string): TestStrategy {
  const strategy = strategies[category]
  
  if (!strategy) {
    const available = Object.keys(strategies).join(', ')
    throw new Error(
      `Unknown test category: "${category}". Available: ${available}`
    )
  }
  
  return strategy
}

/**
 * Check if strategy exists for category
 * 
 * @param category - Test category
 * @returns True if strategy exists
 */
export function hasStrategy(category: string): boolean {
  return category in strategies
}

/**
 * Get all available categories
 * 
 * @returns Array of category names
 */
export function getAvailableCategories(): string[] {
  return Object.keys(strategies)
}

/**
 * Register a new strategy
 * 
 * Allows dynamic registration of strategies at runtime.
 * 
 * @param category - Test category
 * @param strategy - Test strategy
 */
export function registerStrategy(category: string, strategy: TestStrategy): void {
  if (strategies[category]) {
    console.warn(`Overwriting existing strategy for category: ${category}`)
  }
  strategies[category] = strategy
}
