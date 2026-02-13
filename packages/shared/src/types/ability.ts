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
  // Enforcement settings
  enforceOrder?: boolean
  allowInterruption?: boolean
  allowDeviation?: boolean
  
  // Timeout settings
  timeout?: number // Global workflow timeout in milliseconds
  
  // Legacy/optional settings
  trackProgress?: boolean
  createTask?: boolean
  
  // Steps
  steps: AbilityWorkflowStep[]
}

export type StepType = 'handler' | 'user-confirmation' | 'subagent'
export type FailureAction = 'stop' | 'rollback' | 'continue'

export interface ConfirmationOption {
  label: string
  value: string
  action: 'continue' | 'stop'
}

export interface WorkflowStepFailureHandler {
  action: FailureAction
  message?: string
  rollbackHandler?: string
}

export interface WorkflowStepSuccessHandler {
  message?: string
  continueToNext?: boolean
}

export interface AbilityWorkflowStep {
  name: string
  description?: string
  required?: boolean
  type?: StepType
  
  // Handler execution
  handler?: string
  timeout?: number
  
  // User confirmation
  prompt?: string
  options?: ConfirmationOption[]
  
  // Sub-agent delegation
  subagent?: string
  subagentPrompt?: string
  
  // Failure/success handling
  on_failure?: WorkflowStepFailureHandler
  on_success?: WorkflowStepSuccessHandler
  
  // Legacy fields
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
