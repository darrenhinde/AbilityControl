import type { WorkflowState, Ability } from '@ability-control/shared'

export interface BlockResult {
  blocked: boolean
  reason?: string
  workflow?: WorkflowState
  suggestion?: string
}

export interface InterruptionResult {
  allow: boolean
  requireConfirmation: boolean
  message?: string
}

/**
 * Drift prevention system - prevents agent from deviating during workflow execution
 * 
 * Core responsibilities:
 * - Track active workflows per session
 * - Detect workflow-related vs unrelated messages
 * - Block unrelated actions during locked workflows
 * - Handle user interruption attempts
 * - Provide workflow status
 */
export class DriftPrevention {
  private activeWorkflows: Map<string, WorkflowState> = new Map()
  private workflowAbilities: Map<string, Ability> = new Map()
  
  /**
   * Register active workflow
   */
  registerWorkflow(workflowId: string, state: WorkflowState, ability: Ability): void {
    this.activeWorkflows.set(state.sessionId, state)
    this.workflowAbilities.set(workflowId, ability)
  }
  
  /**
   * Unregister workflow (completed/failed/cancelled)
   */
  unregisterWorkflow(workflowId: string): void {
    const state = Array.from(this.activeWorkflows.values()).find(s => s.workflowId === workflowId)
    if (state) {
      this.activeWorkflows.delete(state.sessionId)
    }
    this.workflowAbilities.delete(workflowId)
  }
  
  /**
   * Get active workflow for session
   */
  getActiveWorkflow(sessionId: string): WorkflowState | null {
    return this.activeWorkflows.get(sessionId) || null
  }
  
  /**
   * Check if message is workflow-related
   */
  isWorkflowRelated(message: string, workflow: WorkflowState, ability: Ability): boolean {
    const lowerMessage = message.toLowerCase()
    
    // Check for workflow control keywords
    const controlKeywords = ['cancel', 'stop', 'abort', 'continue', 'skip', 'status', 'progress']
    if (controlKeywords.some(kw => lowerMessage.includes(kw))) {
      return true
    }
    
    // Check for ability name
    if (lowerMessage.includes(workflow.abilityName.toLowerCase())) {
      return true
    }
    
    // Check for current step name
    if (lowerMessage.includes(workflow.currentStepName.toLowerCase())) {
      return true
    }
    
    // Check for workflow-specific keywords from ability
    if (ability.workflow?.steps) {
      const stepNames = ability.workflow.steps.map(s => s.name.toLowerCase())
      if (stepNames.some(name => lowerMessage.includes(name))) {
        return true
      }
    }
    
    return false
  }
  
  /**
   * Check if action should be blocked
   */
  shouldBlockAction(sessionId: string, message: string, abilities: Ability[]): BlockResult {
    const activeWorkflow = this.getActiveWorkflow(sessionId)
    
    if (!activeWorkflow) {
      return { blocked: false }
    }
    
    // If workflow is not locked, allow interruption
    if (!activeWorkflow.locked) {
      return { blocked: false }
    }
    
    const ability = this.workflowAbilities.get(activeWorkflow.workflowId)
    if (!ability) {
      return { blocked: false }
    }
    
    // Check if message is workflow-related
    if (this.isWorkflowRelated(message, activeWorkflow, ability)) {
      return { blocked: false }
    }
    
    // Check if message is trying to trigger another ability
    const isNewAbility = this.detectNewAbilityIntent(message, abilities, ability)
    
    if (isNewAbility) {
      return {
        blocked: true,
        reason: 'workflow_in_progress',
        workflow: activeWorkflow,
        suggestion: `Workflow "${activeWorkflow.abilityName}" is in progress (step ${activeWorkflow.currentStepIndex + 1}/${activeWorkflow.totalSteps}). 
        
Options:
- Continue workflow: Say "continue"
- Cancel workflow: Say "cancel ${activeWorkflow.abilityName}"
- Check status: Say "status"`
      }
    }
    
    return { blocked: false }
  }
  
  /**
   * Handle user interruption attempt
   */
  handleInterruption(sessionId: string, message: string): InterruptionResult {
    const activeWorkflow = this.getActiveWorkflow(sessionId)
    
    if (!activeWorkflow) {
      return { allow: true, requireConfirmation: false }
    }
    
    const ability = this.workflowAbilities.get(activeWorkflow.workflowId)
    if (!ability) {
      return { allow: true, requireConfirmation: false }
    }
    
    // Check if workflow allows interruption
    if (ability.workflow?.allowInterruption !== false) {
      return { allow: true, requireConfirmation: false }
    }
    
    // Workflow is locked, require confirmation
    return {
      allow: false,
      requireConfirmation: true,
      message: `⚠️ Workflow In Progress

Current workflow: ${activeWorkflow.abilityName}
Step: ${activeWorkflow.currentStepIndex + 1}/${activeWorkflow.totalSteps} (${activeWorkflow.progress}%)
Status: ${activeWorkflow.status}

This workflow does not allow interruption. Do you want to:
1. Cancel workflow and start new task
2. Continue current workflow

Reply with "cancel workflow" or "continue"`
    }
  }
  
  /**
   * Detect if message is trying to trigger a new ability
   */
  private detectNewAbilityIntent(message: string, abilities: Ability[], currentAbility: Ability): boolean {
    const lowerMessage = message.toLowerCase()
    
    // Check if message matches any other ability's triggers
    for (const ability of abilities) {
      if (ability.name === currentAbility.name) continue
      
      for (const trigger of ability.triggers) {
        try {
          const regex = new RegExp(trigger.pattern, 'i')
          if (regex.test(message)) {
            return true
          }
        } catch (e) {
          // Invalid regex, skip
          continue
        }
      }
    }
    
    return false
  }
  
  /**
   * Get workflow status message
   */
  getStatusMessage(sessionId: string): string | null {
    const workflow = this.getActiveWorkflow(sessionId)
    if (!workflow) return null
    
    const completedSteps = workflow.completedSteps.length
    const failedSteps = workflow.failedSteps.length
    const skippedSteps = workflow.skippedSteps.length
    
    return `📊 Workflow Status: ${workflow.abilityName}

Progress: ${workflow.progress}% (${workflow.currentStepIndex + 1}/${workflow.totalSteps} steps)
Status: ${workflow.status}
Current Step: ${workflow.currentStepName}

Completed: ${completedSteps}
Failed: ${failedSteps}
Skipped: ${skippedSteps}

Started: ${new Date(workflow.startTime).toLocaleString()}`
  }
  
  /**
   * Clear all workflows for session
   */
  clearSession(sessionId: string): void {
    this.activeWorkflows.delete(sessionId)
  }
  
  /**
   * Get all active workflows
   */
  getAllActiveWorkflows(): WorkflowState[] {
    return Array.from(this.activeWorkflows.values())
  }
}
