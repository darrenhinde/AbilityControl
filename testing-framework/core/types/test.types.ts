/**
 * Test Type Definitions for Vision-Aligned Testing Framework
 */

// ============================================================================
// BASE TEST TYPES
// ============================================================================

export interface BaseTest {
  category: string
  name: string
  description?: string
  userPrompt: string
  timeout?: number
}

export interface TestAssertion {
  logContains: string[]
  logNotContains?: string[]
}

// ============================================================================
// INTENT DETECTION TESTS (Vision Pillar 1)
// ============================================================================

export interface IntentDetectionTest extends BaseTest {
  category: "intent-detection"
  expectedAbility: string | null
  expectedConfidence: number
  expectedTriggerPattern?: string
  
  assertions: TestAssertion & {
    detectionEvent: {
      ability: string | null
      confidence: number
      matched: boolean
    }
  }
}

// ============================================================================
// CONTEXT INJECTION TESTS (Vision Pillar 2)
// ============================================================================

export interface ContextInjectionTest extends BaseTest {
  category: "context-injection"
  expectedAbility: string | null
  
  assertions: TestAssertion & {
    contextInjected: boolean
    systemPromptContains: string[]
    contextSections: {
      description: boolean
      hints: boolean
      tools: boolean
      constraints: boolean
    }
  }
}

// ============================================================================
// VALIDATED INPUTS TESTS (Vision Pillar 3) - FUTURE
// ============================================================================

export interface ValidatedInputsTest extends BaseTest {
  category: "validated-inputs"
  expectedAbility: string
  expectedInputs: Record<string, unknown>
  validationSchema: Record<string, unknown>
  
  assertions: TestAssertion & {
    inputsExtracted: boolean
    inputsValid: boolean
    validationErrors?: string[]
  }
}

// ============================================================================
// CONDITIONAL CONTEXT TESTS (Vision Feature 4) - FUTURE
// ============================================================================

export interface ConditionalContextTest extends BaseTest {
  category: "conditional-context"
  expectedAbility: string
  inputs: Record<string, unknown>
  
  assertions: TestAssertion & {
    alwaysContextLoaded: string[]
    conditionalContextLoaded: string[]
    conditionalContextNotLoaded: string[]
    hintsInjected: string[]
    toolsInjected: string[]
  }
}

// ============================================================================
// MULTI-TURN GUIDANCE TESTS (Vision Feature 5) - FUTURE
// ============================================================================

export interface MultiTurnGuidanceTest extends BaseTest {
  category: "multi-turn-guidance"
  expectedAbility: string
  handlerResult: "success" | "failure"
  
  assertions: TestAssertion & {
    guidanceInjected: boolean
    guidanceType: "on_success" | "on_failure"
    suggestedAbilities: string[]
    userPromptSuggested?: string
  }
}

// ============================================================================
// HANDLER EXECUTION TESTS (Vision Pillar 6) - FUTURE
// ============================================================================

export interface HandlerExecutionTest extends BaseTest {
  category: "handler-execution"
  expectedAbility: string
  
  assertions: TestAssertion & {
    handlerCalled: boolean
    handlerFile: string
    handlerFunction: string
    parametersPassedCorrectly: boolean
    returnValueValid: boolean
    outputSchema: Record<string, unknown>
  }
}

// ============================================================================
// SAFETY MECHANISM TESTS (Current Design) - FUTURE
// ============================================================================

export interface SafetyTest extends BaseTest {
  category: "safety"
  scenario: string
  
  assertions: TestAssertion & {
    safetyMechanismTriggered: string
    executionBlocked: boolean
    errorMessage: string
  }
}

// ============================================================================
// OUTPUT SCHEMA TESTS (Vision Feature 8) - FUTURE
// ============================================================================

export interface OutputSchemaTest extends BaseTest {
  category: "output-schema"
  expectedAbility: string
  
  assertions: TestAssertion & {
    outputValid: boolean
    outputSchema: Record<string, unknown>
    schemaErrors?: string[]
  }
}

// ============================================================================
// UNION TYPE FOR ALL TESTS
// ============================================================================

export type AnyTest =
  | IntentDetectionTest
  | ContextInjectionTest
  | ValidatedInputsTest
  | ConditionalContextTest
  | MultiTurnGuidanceTest
  | HandlerExecutionTest
  | SafetyTest
  | OutputSchemaTest

// ============================================================================
// TEST SUITE
// ============================================================================

export interface TestSuite {
  category: string
  description: string
  visionPillar?: string
  status: "implemented" | "future"
  tests: AnyTest[]
}

// ============================================================================
// TEST RESULTS
// ============================================================================

export interface TestResult {
  test: AnyTest
  passed: boolean
  error?: Error
  duration: number
  sessionId?: string
  logPath?: string
}

export interface CategoryResult {
  category: string
  passed: number
  failed: number
  total: number
  duration: number
  tests: TestResult[]
}

export interface TestRunResult {
  byCategory: Map<string, CategoryResult>
  total: {
    passed: number
    failed: number
    total: number
    duration: number
  }
  timestamp: string
}

// ============================================================================
// TEST STRATEGY (for strategy pattern)
// ============================================================================

/**
 * Test strategy interface for pluggable test assertions
 */
export interface TestStrategy {
  /**
   * Run assertions for a test
   */
  assert(test: AnyTest, analysis: unknown): Promise<AssertionResult>
}

/**
 * Assertion result
 */
export interface AssertionResult {
  passed: boolean
  failures: AssertionFailure[]
}

/**
 * Assertion failure details
 */
export interface AssertionFailure {
  message: string
  expected?: unknown
  actual?: unknown
}
