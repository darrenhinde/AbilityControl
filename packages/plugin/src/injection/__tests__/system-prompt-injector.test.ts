/**
 * Tests for SystemPromptInjector
 */

import { describe, it, expect, beforeEach } from 'bun:test'
import { SystemPromptInjector } from '../system-prompt-injector'
import type { AbilityInstance } from '../../instance/types'
import type { Ability } from '../../types'

describe('SystemPromptInjector', () => {
  let injector: SystemPromptInjector
  
  const mockAbility: Ability = {
    name: 'test-ability',
    description: 'Test ability for testing',
    triggers: [{ pattern: 'test' }],
    context: {
      hints: ['Hint 1', 'Hint 2'],
      constraints: ['Constraint 1', 'Constraint 2']
    },
    tools: [
      { name: 'tool1', description: 'Tool 1' },
      { name: 'tool2', description: 'Tool 2' }
    ]
  }
  
  const mockWorkflowAbility: Ability = {
    name: 'test-workflow',
    description: 'Test workflow ability',
    triggers: [{ pattern: 'workflow' }],
    workflow: {
      steps: [
        { name: 'step-1', description: 'Step 1' },
        { name: 'step-2', description: 'Step 2' },
        { name: 'step-3', description: 'Step 3' }
      ],
      enforceOrder: true,
      allowInterruption: false
    }
  }
  
  beforeEach(() => {
    injector = new SystemPromptInjector()
  })
  
  describe('inject()', () => {
    it('should inject basic ability context', () => {
      const instance: AbilityInstance = {
        id: 'test-id',
        sessionId: 'session-1',
        ability: mockAbility,
        status: 'active',
        activatedAt: Date.now(),
        expiresAt: Date.now() + 5000,
        context: {
          userMessage: 'test message',
          extractedParams: {}
        }
      }
      
      const systemPrompt: string[] = []
      injector.inject(instance, systemPrompt)
      
      expect(systemPrompt.length).toBe(1)
      expect(systemPrompt[0]).toContain('# ⚡ Active Ability')
      expect(systemPrompt[0]).toContain('test-ability')
      expect(systemPrompt[0]).toContain('IMPORTANT')
    })
    
    it('should inject workflow state', () => {
      const instance: AbilityInstance = {
        id: 'test-id',
        sessionId: 'session-1',
        ability: mockWorkflowAbility,
        status: 'active',
        activatedAt: Date.now(),
        expiresAt: Date.now() + 5000,
        context: {
          userMessage: 'test workflow',
          extractedParams: {}
        },
        workflow: {
          currentStepIndex: 1,
          currentStepName: 'step-2',
          totalSteps: 3,
          completedSteps: ['step-1'],
          failedSteps: [],
          progress: 33
        }
      }
      
      const systemPrompt: string[] = []
      injector.inject(instance, systemPrompt)
      
      expect(systemPrompt.length).toBe(1)
      expect(systemPrompt[0]).toContain('🔄 Workflow In Progress')
      expect(systemPrompt[0]).toContain('**Current Step:** step-2 (2/3)')
      expect(systemPrompt[0]).toContain('**Progress:** 33%')
      expect(systemPrompt[0]).toContain('**Completed Steps:** step-1')
    })
    
    it('should inject drift prevention warnings', () => {
      const instance: AbilityInstance = {
        id: 'test-id',
        sessionId: 'session-1',
        ability: mockWorkflowAbility,
        status: 'active',
        activatedAt: Date.now(),
        expiresAt: Date.now() + 5000,
        context: {
          userMessage: 'test workflow',
          extractedParams: {}
        },
        workflow: {
          currentStepIndex: 1,
          currentStepName: 'step-2',
          totalSteps: 3,
          completedSteps: ['step-1'],
          failedSteps: [],
          progress: 33
        }
      }
      
      const systemPrompt: string[] = []
      injector.inject(instance, systemPrompt)
      
      expect(systemPrompt[0]).toContain('⚠️ CRITICAL RULES (Drift Prevention)')
      expect(systemPrompt[0]).toContain('**Complete current step before proceeding:** step-2')
      expect(systemPrompt[0]).toContain('**Do NOT skip steps or change order**')
      expect(systemPrompt[0]).toContain('**Do NOT start new tasks outside this workflow**')
      expect(systemPrompt[0]).toContain('**Remaining Steps:** step-3')
    })
    
    it('should show "None" for completed steps when empty', () => {
      const instance: AbilityInstance = {
        id: 'test-id',
        sessionId: 'session-1',
        ability: mockWorkflowAbility,
        status: 'active',
        activatedAt: Date.now(),
        expiresAt: Date.now() + 5000,
        context: {
          userMessage: 'test workflow',
          extractedParams: {}
        },
        workflow: {
          currentStepIndex: 0,
          currentStepName: 'step-1',
          totalSteps: 3,
          completedSteps: [],
          failedSteps: [],
          progress: 0
        }
      }
      
      const systemPrompt: string[] = []
      injector.inject(instance, systemPrompt)
      
      expect(systemPrompt[0]).toContain('**Completed Steps:** None')
    })
    
    it('should show "None" for remaining steps when all complete', () => {
      const instance: AbilityInstance = {
        id: 'test-id',
        sessionId: 'session-1',
        ability: mockWorkflowAbility,
        status: 'active',
        activatedAt: Date.now(),
        expiresAt: Date.now() + 5000,
        context: {
          userMessage: 'test workflow',
          extractedParams: {}
        },
        workflow: {
          currentStepIndex: 2,
          currentStepName: 'step-3',
          totalSteps: 3,
          completedSteps: ['step-1', 'step-2'],
          failedSteps: [],
          progress: 67
        }
      }
      
      const systemPrompt: string[] = []
      injector.inject(instance, systemPrompt)
      
      expect(systemPrompt[0]).toContain('**Remaining Steps:** None')
    })
    
    it('should not inject workflow state for non-workflow abilities', () => {
      const instance: AbilityInstance = {
        id: 'test-id',
        sessionId: 'session-1',
        ability: mockAbility,
        status: 'active',
        activatedAt: Date.now(),
        expiresAt: Date.now() + 5000,
        context: {
          userMessage: 'test message',
          extractedParams: {}
        }
      }
      
      const systemPrompt: string[] = []
      injector.inject(instance, systemPrompt)
      
      expect(systemPrompt[0]).not.toContain('🔄 Workflow In Progress')
      expect(systemPrompt[0]).not.toContain('⚠️ CRITICAL RULES')
    })
    
    it('should append to existing system prompt', () => {
      const instance: AbilityInstance = {
        id: 'test-id',
        sessionId: 'session-1',
        ability: mockAbility,
        status: 'active',
        activatedAt: Date.now(),
        expiresAt: Date.now() + 5000,
        context: {
          userMessage: 'test message',
          extractedParams: {}
        }
      }
      
      const systemPrompt: string[] = ['Existing system prompt']
      injector.inject(instance, systemPrompt)
      
      expect(systemPrompt.length).toBe(2)
      expect(systemPrompt[0]).toBe('Existing system prompt')
      expect(systemPrompt[1]).toContain('# ⚡ Active Ability')
    })
  })
})
