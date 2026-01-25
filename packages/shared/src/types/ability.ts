/**
 * Ability type definitions
 */

export interface Ability {
  name: string
  version: string
  description: string
  triggers: Trigger[]
  context?: Context
  handler?: Handler
  workflow?: Workflow
  permissions?: Permissions
  metadata?: Metadata
}

export interface Trigger {
  pattern: string
  confidence?: number
  examples?: string[]
  exclude?: string[]
  requires?: string[]
  boostIf?: string[]
  penalizeIf?: string[]
}

export interface Context {
  always?: ContextDefinition
  conditional?: ConditionalContext[]
  tools?: Tool[]
  constraints?: string[]
}

export interface ContextDefinition {
  files?: string[]
  hints?: string[]
}

export interface ConditionalContext extends ContextDefinition {
  when: string
  tools?: Tool[]
}

export interface Tool {
  name: string
  description: string
}

export interface Handler {
  file: string
  function: string
  params?: Record<string, any>
  timeout?: number
}

export interface Workflow {
  trackProgress?: boolean
  createTask?: boolean
  steps: AbilityWorkflowStep[]
}

export interface AbilityWorkflowStep {
  name: string
  handler: string
  depends_on?: string[]
  params?: Record<string, any>
  estimatedDuration?: number
}

export interface Permissions {
  allowedTools?: string[]
  allowedPaths?: string[]
  deniedPaths?: string[]
  requireConfirmation?: boolean
}

export interface Metadata {
  author?: string
  license?: string
  repository?: string
  tags?: string[]
  dependencies?: Dependencies
}

export interface Dependencies {
  abilities?: string[]
  skills?: string[]
  npm?: string[]
}
