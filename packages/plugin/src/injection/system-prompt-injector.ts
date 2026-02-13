/**
 * SystemPromptInjector - Injects ability context into system prompt
 * 
 * Responsibilities:
 * - Format ability context (hints, tools, constraints)
 * - Include workflow state if active
 * - Include drift prevention warnings
 * - Inject into output.system array
 */

import type { AbilityInstance } from '../instance/types'
import type { LoadedContextFile } from '../context-file-loader'
import { ContextFormatter } from '../context-formatter'

export class SystemPromptInjector {
  private formatter: ContextFormatter
  
  constructor() {
    this.formatter = new ContextFormatter()
  }
  
  /**
   * Inject ability context into system prompt
   * 
   * @param instance - Active ability instance
   * @param systemPrompt - System prompt array to inject into
   * @param contextFiles - Loaded context files (optional)
   */
  inject(
    instance: AbilityInstance,
    systemPrompt: string[],
    contextFiles: LoadedContextFile[] = []
  ): void {
    try {
      // Validate instance
      if (!instance || !instance.ability) {
        console.error('[SystemPromptInjector] Invalid instance provided')
        return
      }
      
      // Format ability context
      const abilityContext = this.formatter.formatAbilityContext(
        instance.ability,
        contextFiles
      )
      
      // Build system prompt section
      let prompt = `
# ⚡ Active Ability

${abilityContext}

**IMPORTANT**: Follow the context hints, use the available tools, and respect the constraints listed above.
`
      
      // Add workflow state if active
      if (instance.workflow) {
        prompt += this.formatWorkflowState(instance)
      }
      
      // Add drift prevention warnings if workflow is in progress
      if (instance.workflow && instance.workflow.currentStepIndex >= 0) {
        prompt += this.formatDriftPrevention(instance)
      }
      
      // Inject into system prompt
      systemPrompt.push(prompt)
    } catch (error) {
      console.error('[SystemPromptInjector] Failed to inject context:', error)
      // Don't throw - gracefully degrade
    }
  }
  
  /**
   * Format workflow state for system prompt
   * 
   * @param instance - Ability instance with workflow
   * @returns Formatted workflow state markdown
   */
  private formatWorkflowState(instance: AbilityInstance): string {
    if (!instance.workflow) return ''
    
    const { 
      currentStepName, 
      currentStepIndex, 
      totalSteps, 
      completedSteps, 
      progress 
    } = instance.workflow
    
    // Validate step index
    if (currentStepIndex < 0 || currentStepIndex >= totalSteps) {
      console.error(
        `[SystemPromptInjector] Invalid step index ${currentStepIndex}/${totalSteps} for instance ${instance.id}`
      )
    }
    
    const completedList = completedSteps.length > 0 
      ? completedSteps.join(', ') 
      : 'None'
    
    return `

## 🔄 Workflow In Progress

**Current Step:** ${currentStepName} (${currentStepIndex + 1}/${totalSteps})
**Progress:** ${progress}%
**Completed Steps:** ${completedList}

`
  }
  
  /**
   * Format drift prevention warnings for system prompt
   * 
   * @param instance - Ability instance with workflow
   * @returns Formatted drift prevention warnings
   */
  private formatDriftPrevention(instance: AbilityInstance): string {
    if (!instance.workflow || !instance.ability.workflow) return ''
    
    const { currentStepName, totalSteps, currentStepIndex } = instance.workflow
    
    // Get remaining steps
    const remainingSteps = instance.ability.workflow.steps
      .slice(currentStepIndex + 1)
      .map((s: any) => s.name)
      .join(', ')
    
    const remainingList = remainingSteps || 'None'
    
    return `

## ⚠️ CRITICAL RULES (Drift Prevention)

- **Complete current step before proceeding:** ${currentStepName}
- **Do NOT skip steps or change order**
- **Do NOT start new tasks outside this workflow**
- **Do NOT deviate from the workflow plan**
- **Ask user before adding steps not in the workflow**

**Remaining Steps:** ${remainingList}

`
  }
}
