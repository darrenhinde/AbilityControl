/**
 * Handler type definitions
 */

export interface HandlerContext {
  ability: Readonly<any> // Will be Ability type
  params: Record<string, any>
  client: any // Will be PluginClient type
  logger: Logger
  progress: ProgressTracker
  workflow?: Readonly<WorkflowState>  // Current workflow state (if in workflow)
  step?: Readonly<any>  // Current step (if in workflow)
}

export type WorkflowStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled'
export type StepResult = 'success' | 'failure' | 'skipped'

export interface WorkflowState {
  abilityName: string
  sessionId: string
  workflowId: string
  
  currentStepIndex: number
  currentStepName: string
  
  status: WorkflowStatus
  
  startTime: number
  endTime?: number
  
  completedSteps: string[]
  failedSteps: string[]
  skippedSteps: string[]
  
  stepResults: Record<string, StepExecutionResult>
  
  locked: boolean
  
  totalSteps: number
  progress: number
}

export interface StepExecutionResult {
  stepName: string
  result: StepResult
  startTime: number
  endTime: number
  duration: number
  output?: any
  error?: string
}

export interface HandlerResult {
  success: boolean
  message: string
  data?: any
  error?: Error
}

export interface Logger {
  debug(message: string, ...args: any[]): void
  info(message: string, ...args: any[]): void
  warn(message: string, ...args: any[]): void
  error(message: string, ...args: any[]): void
}

export interface ProgressTracker {
  update(progress: ProgressUpdate): Promise<void>
}

export interface ProgressUpdate {
  step: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  message: string
  percentage?: number
}
