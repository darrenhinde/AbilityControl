import type { Ability, WorkflowState, WorkflowStatus, StepExecutionResult, StepResult } from '@ability-control/shared'
import { writeFile, readFile, mkdir, rename, unlink } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

/**
 * Workflow state machine - enforces step order and manages execution state
 * 
 * Core responsibilities:
 * - Initialize workflow execution
 * - Enforce step order (cannot skip steps)
 * - Track step completion/failure/skipped
 * - Validate state transitions
 * - Persist state to disk
 */
export class WorkflowStateMachine {
  private states: Map<string, WorkflowState> = new Map()
  private stateDir: string
  private initPromise: Promise<void> | null = null
  
  constructor(stateDir: string = '.tmp/ability-control/workflows') {
    this.stateDir = stateDir
  }
  
  /**
   * Ensure state directory exists (thread-safe)
   */
  private async ensureStateDir(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = (async () => {
        try {
          await mkdir(this.stateDir, { recursive: true })
        } catch (err: any) {
          // Ignore EEXIST errors
          if (err.code !== 'EEXIST') throw err
        }
      })()
    }
    await this.initPromise
  }
  
  /**
   * Initialize a new workflow execution
   */
  initialize(ability: Ability, sessionId: string): WorkflowState {
    if (!ability.workflow) {
      throw new Error(`Ability ${ability.name} has no workflow defined`)
    }
    
    const workflowId = this.generateWorkflowId(ability.name, sessionId)
    
    const state: WorkflowState = {
      abilityName: ability.name,
      sessionId,
      workflowId,
      
      currentStepIndex: 0,
      currentStepName: ability.workflow.steps[0]?.name || '',
      
      status: 'pending',
      
      startTime: Date.now(),
      
      completedSteps: [],
      failedSteps: [],
      skippedSteps: [],
      
      stepResults: {},
      
      locked: ability.workflow.allowInterruption === false,
      
      totalSteps: ability.workflow.steps.length,
      progress: 0
    }
    
    this.states.set(workflowId, state)
    return state
  }
  
  /**
   * Get current workflow state
   */
  getState(workflowId: string): WorkflowState | null {
    return this.states.get(workflowId) || null
  }
  
  /**
   * Get all active workflows for a session
   */
  getActiveWorkflows(sessionId: string): WorkflowState[] {
    return Array.from(this.states.values()).filter(
      state => state.sessionId === sessionId && 
               (state.status === 'pending' || state.status === 'in_progress')
    )
  }
  
  /**
   * Transition to next step
   */
  nextStep(workflowId: string): WorkflowState {
    const state = this.getState(workflowId)
    if (!state) {
      throw new Error(`Workflow ${workflowId} not found`)
    }
    
    if (state.status === 'completed' || state.status === 'failed' || state.status === 'cancelled') {
      throw new Error(`Workflow ${workflowId} is ${state.status}, cannot transition`)
    }
    
    const nextIndex = state.currentStepIndex + 1
    
    if (nextIndex >= state.totalSteps) {
      // Workflow complete
      state.status = 'completed'
      state.endTime = Date.now()
      state.progress = 100
      state.locked = false
      this.states.set(workflowId, state)
      return state
    }
    
    // Move to next step
    state.currentStepIndex = nextIndex
    state.currentStepName = '' // Will be set by orchestrator
    state.status = 'in_progress'
    state.progress = Math.round((nextIndex / state.totalSteps) * 100)
    
    this.states.set(workflowId, state)
    return state
  }
  
  /**
   * Mark current step as complete
   */
  completeStep(workflowId: string, result: StepExecutionResult): WorkflowState {
    const state = this.getState(workflowId)
    if (!state) {
      throw new Error(`Workflow ${workflowId} not found`)
    }
    
    state.completedSteps.push(result.stepName)
    state.stepResults[result.stepName] = result
    
    this.states.set(workflowId, state)
    return state
  }
  
  /**
   * Mark current step as failed
   */
  failStep(workflowId: string, error: string): WorkflowState {
    const state = this.getState(workflowId)
    if (!state) {
      throw new Error(`Workflow ${workflowId} not found`)
    }
    
    state.failedSteps.push(state.currentStepName)
    state.stepResults[state.currentStepName] = {
      stepName: state.currentStepName,
      result: 'failure',
      startTime: Date.now(),
      endTime: Date.now(),
      duration: 0,
      error
    }
    
    state.status = 'failed'
    state.endTime = Date.now()
    state.locked = false
    
    this.states.set(workflowId, state)
    return state
  }
  
  /**
   * Skip current step
   */
  skipStep(workflowId: string, reason: string): WorkflowState {
    const state = this.getState(workflowId)
    if (!state) {
      throw new Error(`Workflow ${workflowId} not found`)
    }
    
    state.skippedSteps.push(state.currentStepName)
    state.stepResults[state.currentStepName] = {
      stepName: state.currentStepName,
      result: 'skipped',
      startTime: Date.now(),
      endTime: Date.now(),
      duration: 0,
      output: { reason }
    }
    
    this.states.set(workflowId, state)
    return state
  }
  
  /**
   * Cancel workflow
   */
  cancel(workflowId: string): WorkflowState {
    const state = this.getState(workflowId)
    if (!state) {
      throw new Error(`Workflow ${workflowId} not found`)
    }
    
    state.status = 'cancelled'
    state.endTime = Date.now()
    state.locked = false
    
    this.states.set(workflowId, state)
    return state
  }
  
  /**
   * Validate if transition to step is allowed
   */
  canTransition(workflowId: string, toStepIndex: number): boolean {
    const state = this.getState(workflowId)
    if (!state) return false
    
    // Can only move forward one step at a time (enforceOrder)
    return toStepIndex === state.currentStepIndex + 1
  }
  
  /**
   * Persist state to disk with atomic writes and security checks
   */
  async saveState(workflowId: string): Promise<void> {
    // SECURITY: Validate workflow ID FIRST (before any operations)
    this.validateWorkflowId(workflowId)
    
    const state = this.getState(workflowId)
    if (!state) {
      throw new Error(`Workflow ${workflowId} not found`)
    }
    
    // Ensure directory exists (thread-safe)
    await this.ensureStateDir()
    
    const filePath = join(this.stateDir, `${workflowId}.json`)
    
    // SECURITY: Verify resolved path is within stateDir
    if (!filePath.startsWith(this.stateDir)) {
      throw new Error(`Path traversal detected: ${workflowId}`)
    }
    
    // Use atomic write (write to temp file, then rename)
    const tempPath = `${filePath}.tmp`
    try {
      await writeFile(tempPath, JSON.stringify(state, null, 2), 'utf-8')
      await rename(tempPath, filePath) // Atomic on POSIX systems
    } catch (error) {
      // Clean up temp file on error
      try {
        await unlink(tempPath)
      } catch {
        // Ignore cleanup errors
      }
      throw error
    }
  }
  
  /**
   * Load state from disk with security checks
   */
  async loadState(workflowId: string): Promise<WorkflowState | null> {
    // SECURITY: Validate workflow ID
    this.validateWorkflowId(workflowId)
    
    const filePath = join(this.stateDir, `${workflowId}.json`)
    
    // SECURITY: Verify resolved path is within stateDir
    if (!filePath.startsWith(this.stateDir)) {
      throw new Error(`Path traversal detected: ${workflowId}`)
    }
    
    if (!existsSync(filePath)) {
      return null
    }
    
    const content = await readFile(filePath, 'utf-8')
    const state = JSON.parse(content) as WorkflowState
    
    // TODO: Add Zod validation here for loaded state
    
    this.states.set(workflowId, state)
    return state
  }
  
  /**
   * Clean up completed/failed workflows
   */
  cleanup(sessionId?: string): void {
    const toDelete: string[] = []
    
    for (const [workflowId, state] of this.states.entries()) {
      if (sessionId && state.sessionId !== sessionId) continue
      
      if (state.status === 'completed' || state.status === 'failed' || state.status === 'cancelled') {
        toDelete.push(workflowId)
      }
    }
    
    for (const workflowId of toDelete) {
      this.states.delete(workflowId)
    }
  }
  
  /**
   * Generate unique workflow ID with sanitized inputs
   */
  private generateWorkflowId(abilityName: string, sessionId: string): string {
    // SECURITY: Sanitize inputs to prevent path traversal
    const sanitizedAbility = abilityName.replace(/[^a-zA-Z0-9-_]/g, '_')
    const sanitizedSession = sessionId.replace(/[^a-zA-Z0-9-_]/g, '_').substring(0, 8)
    
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(7)
    
    return `${sanitizedAbility}-${sanitizedSession}-${timestamp}-${random}`
  }
  
  /**
   * Validate workflow ID to prevent path traversal
   */
  private validateWorkflowId(workflowId: string): void {
    if (workflowId.includes('..') || workflowId.includes('/') || workflowId.includes('\\')) {
      throw new Error(`Invalid workflow ID: ${workflowId}. Path traversal detected.`)
    }
    
    // Only allow alphanumeric, hyphens, and underscores
    if (!/^[a-zA-Z0-9-_]+$/.test(workflowId)) {
      throw new Error(`Invalid workflow ID format: ${workflowId}`)
    }
  }
}
