/**
 * Workflow type definitions
 */

export interface WorkflowDefinition {
  name: string
  description: string
  steps: WorkflowStep[]
  trackProgress?: boolean
  createTask?: boolean
}

export interface WorkflowStep {
  name: string
  handler: string
  depends_on?: string[]
  params?: Record<string, any>
  estimatedDuration?: number
  optional?: boolean
}

export interface WorkflowExecution {
  workflowName: string
  startTime: Date
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  steps: StepExecution[]
  percentage: number
}

export interface StepExecution {
  name: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped'
  startTime?: Date
  endTime?: Date
  duration?: number
  message?: string
  error?: Error
}
