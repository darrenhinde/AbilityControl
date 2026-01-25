/**
 * Core types for GuardrailsControl plugin
 */

export interface Trigger {
  pattern: string
  examples?: string[]
}

export interface ContextHints {
  hints?: string[]
  constraints?: string[]
}

export interface Tool {
  name: string
  description: string
}

export interface Ability {
  name: string
  description: string
  triggers: Trigger[]
  context?: ContextHints
  tools?: Tool[]
  timeout?: number
}

export interface DetectionResult {
  matched: boolean
  ability: Ability | null
  confidence: number
  extractedParams?: Record<string, string>
}

export interface ProcessMessageResult {
  shouldInject: boolean
  ability: Ability | null
  formattedContext: string | null
}
