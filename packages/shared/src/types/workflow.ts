/**
 * Workflow system types - Re-export from ability.ts and handler.ts
 * 
 * This file exists for backward compatibility and convenience.
 * All workflow types are now defined in ability.ts and handler.ts
 */

export type {
  Workflow,
  AbilityWorkflowStep as WorkflowStep,
  StepType,
  FailureAction,
  ConfirmationOption,
  WorkflowStepFailureHandler,
  WorkflowStepSuccessHandler
} from './ability.js'

export type {
  WorkflowState,
  WorkflowStatus,
  StepResult,
  StepExecutionResult,
  HandlerContext,
  ProgressUpdate,
  ProgressTracker
} from './handler.js'
