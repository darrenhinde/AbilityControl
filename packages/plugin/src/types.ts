/**
 * Core types for AbilityControl plugin
 */

export interface Trigger {
  pattern: string
  examples?: string[]
}

export interface ContextFile {
  path: string
  description: string
  conditional?: string
  maxTokens?: number
}

export interface ContextHints {
  hints?: string[]
  files?: ContextFile[]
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
  workflow?: any  // Workflow configuration (imported from @ability-control/shared)
  _sourceDir?: string  // Internal: directory where ability was loaded from
}

export interface DetectionResult {
  matched: boolean
  ability: Ability | null
  confidence: number
  extractedParams?: Record<string, string>
  llmReasoning?: string  // LLM validation reasoning (Phase 1.5)
}

export interface ProcessMessageResult {
  shouldInject: boolean
  ability: Ability | null
  formattedContext: string | null
}

// Re-export instance types
export type { 
  AbilityInstance, 
  InstanceStatus, 
  InstanceManagerConfig 
} from './instance/types'
