import type { Ability, WorkflowState, WorkflowStatus, HandlerContext } from '@ability-control/shared'
import { WorkflowStateMachine } from './state-machine'
import { DriftPrevention } from './drift-prevention'
import { HandlerExecutor } from './handler-executor'

export interface WorkflowExecutionResult {
  workflowId: string
  status: WorkflowStatus
  completedSteps: string[]
  failedSteps: string[]
  error?: string
  duration: number
}

/**
 * Workflow orchestrator - main controller for workflow execution
 * 
 * Core responsibilities:
 * - Initialize and execute workflows
 * - Coordinate state machine, drift prevention, and handler execution
 * - Handle step failures and rollbacks
 * - Persist workflow state
 * - Provide workflow status
 */
export class WorkflowOrchestrator {
  private stateMachine: WorkflowStateMachine
  private driftPrevention: DriftPrevention
  private handlerExecutor: HandlerExecutor
  
  constructor() {
    this.stateMachine = new WorkflowStateMachine()
    this.driftPrevention = new DriftPrevention()
    this.handlerExecutor = new HandlerExecutor()
  }
  
  /**
   * Start workflow execution with global timeout
   */
  async startWorkflow(
    ability: Ability,
    sessionId: string,
    params: Record<string, any>,
    client: any,
    logger: any
  ): Promise<WorkflowExecutionResult> {
    if (!ability.workflow) {
      throw new Error(`Ability ${ability.name} has no workflow`)
    }
    
    // Initialize workflow state
    const state = this.stateMachine.initialize(ability, sessionId)
    
    // Register with drift prevention
    this.driftPrevention.registerWorkflow(state.workflowId, state, ability)
    
    logger.info(`Starting workflow: ${ability.name} (${state.workflowId})`)
    
    // Apply global workflow timeout
    const timeout = ability.workflow.timeout || 300000 // 5 minutes default
    
    try {
      return await Promise.race([
        this.executeWorkflow(state, ability, client, logger, params),
        this.createWorkflowTimeout(timeout, state.workflowId, logger)
      ])
    } catch (error) {
      logger.error(`Workflow failed: ${error}`)
      
      this.stateMachine.failStep(state.workflowId, error instanceof Error ? error.message : String(error))
      this.driftPrevention.unregisterWorkflow(state.workflowId)
      
      return {
        workflowId: state.workflowId,
        status: 'failed',
        completedSteps: state.completedSteps,
        failedSteps: state.failedSteps,
        error: error instanceof Error ? error.message : String(error),
        duration: Date.now() - state.startTime
      }
    }
  }
  
  /**
   * Create workflow timeout promise
   */
  private createWorkflowTimeout(timeout: number, workflowId: string, logger: any): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => {
        logger.error(`Workflow ${workflowId} timed out after ${timeout}ms`)
        this.stateMachine.failStep(workflowId, `Workflow timed out after ${timeout}ms`)
        reject(new Error(`Workflow timed out after ${timeout}ms`))
      }, timeout)
    })
  }
  
  /**
   * Execute workflow (extracted for timeout handling)
   */
  private async executeWorkflow(
    state: WorkflowState,
    ability: Ability,
    client: any,
    logger: any,
    params: Record<string, any>
  ): Promise<WorkflowExecutionResult> {
    if (!ability.workflow) {
      throw new Error(`Ability ${ability.name} has no workflow`)
    }
    
    try {
      // Execute all steps
      for (let i = 0; i < ability.workflow.steps.length; i++) {
        const step = ability.workflow.steps[i]
        
        // Update current step
        state.currentStepName = step.name
        state.currentStepIndex = i
        
        logger.info(`Executing step ${i + 1}/${ability.workflow.steps.length}: ${step.name}`)
        
        // Capture step start time
        const stepStartTime = Date.now()
        
        // Execute step
        const stepResult = await this.executeStep(state.workflowId, ability, client, logger, params)
        
        // Capture step end time
        const stepEndTime = Date.now()
        
        // Handle result
        if (stepResult.result === 'failure') {
          // Handle failure
          const failureAction = step.on_failure?.action || 'stop'
          
          if (failureAction === 'stop') {
            logger.error(`Step ${step.name} failed. Stopping workflow.`)
            this.stateMachine.completeStep(state.workflowId, {
              stepName: step.name,
              result: 'failure',
              startTime: stepStartTime,
              endTime: stepEndTime,
              duration: stepEndTime - stepStartTime,
              error: stepResult.error
            })
            this.stateMachine.failStep(state.workflowId, stepResult.error || 'Unknown error')
            break
          } else if (failureAction === 'rollback') {
            logger.error(`Step ${step.name} failed. Rolling back...`)
            this.stateMachine.completeStep(state.workflowId, {
              stepName: step.name,
              result: 'failure',
              startTime: stepStartTime,
              endTime: stepEndTime,
              duration: stepEndTime - stepStartTime,
              error: stepResult.error
            })
            await this.rollback(state.workflowId, ability, client, logger)
            this.stateMachine.failStep(state.workflowId, stepResult.error || 'Unknown error')
            break
          } else if (failureAction === 'continue') {
            logger.warn(`Step ${step.name} failed but continuing...`)
            this.stateMachine.completeStep(state.workflowId, {
              stepName: step.name,
              result: 'failure',
              startTime: stepStartTime,
              endTime: stepEndTime,
              duration: stepEndTime - stepStartTime,
              error: stepResult.error
            })
          }
        } else if (stepResult.result === 'skipped') {
          logger.info(`Step ${step.name} skipped`)
          this.stateMachine.skipStep(state.workflowId, 'Condition not met')
        } else {
          // Success
          logger.info(`Step ${step.name} completed successfully`)
          this.stateMachine.completeStep(state.workflowId, {
            stepName: step.name,
            result: 'success',
            startTime: stepStartTime,
            endTime: stepEndTime,
            duration: stepEndTime - stepStartTime,
            output: stepResult.output
          })
        }
        
        // Move to next step
        if (i < ability.workflow.steps.length - 1) {
          this.stateMachine.nextStep(state.workflowId)
        }
      }
      
      // Mark workflow as complete (get final state)
      const finalState = this.stateMachine.getState(state.workflowId)!
      if (finalState.status !== 'failed') {
        finalState.status = 'completed'
        finalState.endTime = Date.now()
        finalState.progress = 100
        finalState.locked = false
      }
      
      // Unregister from drift prevention
      this.driftPrevention.unregisterWorkflow(state.workflowId)
      
      // Save final state
      await this.stateMachine.saveState(state.workflowId)
      
      return {
        workflowId: state.workflowId,
        status: finalState.status,
        completedSteps: finalState.completedSteps,
        failedSteps: finalState.failedSteps,
        duration: Date.now() - state.startTime
      }
    } catch (error) {
      logger.error(`Workflow failed: ${error}`)
      
      this.stateMachine.failStep(state.workflowId, error instanceof Error ? error.message : String(error))
      this.driftPrevention.unregisterWorkflow(state.workflowId)
      
      return {
        workflowId: state.workflowId,
        status: 'failed',
        completedSteps: state.completedSteps,
        failedSteps: state.failedSteps,
        error: error instanceof Error ? error.message : String(error),
        duration: Date.now() - state.startTime
      }
    }
  }
  
  /**
   * Execute single step
   */
  private async executeStep(
    workflowId: string,
    ability: Ability,
    client: any,
    logger: any,
    params: Record<string, any>
  ): Promise<{ result: 'success' | 'failure' | 'skipped', output?: any, error?: string, duration: number }> {
    const state = this.stateMachine.getState(workflowId)
    if (!state) {
      throw new Error(`Workflow ${workflowId} not found`)
    }
    
    const step = ability.workflow!.steps[state.currentStepIndex]
    
    // Create handler context
    const context: HandlerContext = {
      ability,
      params,
      client,
      logger,
      workflow: state,
      progress: this.handlerExecutor.createProgressTracker(workflowId, step.name),
      step
    }
    
    const startTime = Date.now()
    
    // Execute based on step type
    if (step.type === 'user-confirmation') {
      try {
        // Show confirmation prompt to user
        logger.info(`Waiting for user confirmation: ${step.name}`)
        
        // Check if client has TUI capabilities
        if (client.tui && typeof client.tui.showConfirmation === 'function') {
          const response = await client.tui.showConfirmation({
            title: step.name,
            message: step.prompt || step.description || 'Continue with workflow?',
            options: step.options || [
              { label: 'Continue', value: 'continue', action: 'continue' },
              { label: 'Cancel', value: 'cancel', action: 'stop' }
            ]
          })
          
          const selectedOption = step.options?.find(opt => opt.value === response.value)
          
          if (selectedOption?.action === 'stop' || response.value === 'cancel') {
            return {
              result: 'failure',
              error: 'User cancelled workflow',
              duration: Date.now() - startTime
            }
          }
          
          return {
            result: 'success',
            output: { userResponse: response.value },
            duration: Date.now() - startTime
          }
        } else {
          // Fallback: Log warning and auto-continue
          logger.warn('TUI not available for user confirmation. Auto-continuing...')
          return {
            result: 'success',
            output: { userResponse: 'auto-continue' },
            duration: Date.now() - startTime
          }
        }
      } catch (error) {
        return {
          result: 'failure',
          error: `Confirmation failed: ${error}`,
          duration: Date.now() - startTime
        }
      }
    } else if (step.type === 'subagent') {
      try {
        // Execute subagent task
        logger.info(`Executing subagent: ${step.subagent || 'general'}`)
        
        // Check if client has task execution capabilities
        if (client.task && typeof client.task.execute === 'function') {
          const subagentResult = await client.task.execute({
            type: step.subagent || 'general',
            prompt: step.subagentPrompt || step.description || '',
            timeout: step.timeout || 60000
          })
          
          return {
            result: 'success',
            output: subagentResult,
            duration: Date.now() - startTime
          }
        } else {
          // Fallback: Log warning and skip
          logger.warn('Task execution not available. Skipping subagent step...')
          return {
            result: 'skipped',
            output: { reason: 'Task execution not available' },
            duration: Date.now() - startTime
          }
        }
      } catch (error) {
        return {
          result: 'failure',
          error: `Subagent failed: ${error}`,
          duration: Date.now() - startTime
        }
      }
    } else {
      // Handler execution
      const result = await this.handlerExecutor.execute(step, context)
      
      return {
        result: result.success ? 'success' : 'failure',
        output: result.output,
        error: result.error,
        duration: result.duration
      }
    }
  }
  
  /**
   * Rollback workflow - executes rollback handlers for all completed steps in reverse order
   */
  private async rollback(
    workflowId: string,
    ability: Ability,
    client: any,
    logger: any
  ): Promise<void> {
    const state = this.stateMachine.getState(workflowId)
    if (!state) return
    
    logger.info(`Starting rollback for workflow ${workflowId}`)
    
    // Rollback completed steps in REVERSE order
    const completedSteps = [...state.completedSteps].reverse()
    
    for (const stepName of completedSteps) {
      const step = ability.workflow!.steps.find(s => s.name === stepName)
      if (!step?.on_failure?.rollbackHandler) {
        logger.warn(`No rollback handler for step: ${stepName}`)
        continue
      }
      
      logger.info(`Rolling back step: ${stepName}`)
      
      try {
        const rollbackHandler = await this.handlerExecutor.loadHandler(
          step.on_failure.rollbackHandler
        )
        
        const context: HandlerContext = {
          ability,
          params: state.stepResults[stepName]?.output || {},
          client,
          logger,
          workflow: state,
          progress: this.handlerExecutor.createProgressTracker(workflowId, `rollback-${stepName}`),
          step
        }
        
        await rollbackHandler.execute(context)
        logger.info(`✅ Rolled back step: ${stepName}`)
      } catch (error) {
        logger.error(`❌ Rollback failed for step ${stepName}: ${error}`)
        // Continue rolling back other steps even if one fails
      }
    }
    
    logger.info('Rollback completed')
  }
  
  /**
   * Cancel workflow
   */
  async cancelWorkflow(workflowId: string): Promise<void> {
    this.stateMachine.cancel(workflowId)
    this.driftPrevention.unregisterWorkflow(workflowId)
    await this.stateMachine.saveState(workflowId)
  }
  
  /**
   * Get workflow status
   */
  getStatus(workflowId: string): WorkflowState | null {
    return this.stateMachine.getState(workflowId)
  }
  
  /**
   * Get drift prevention instance
   */
  getDriftPrevention(): DriftPrevention {
    return this.driftPrevention
  }
  
  /**
   * Get state machine instance
   */
  getStateMachine(): WorkflowStateMachine {
    return this.stateMachine
  }
}
