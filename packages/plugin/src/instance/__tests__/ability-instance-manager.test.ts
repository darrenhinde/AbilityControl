/**
 * Tests for AbilityInstanceManager
 */

import { describe, it, expect, beforeEach, afterEach } from 'bun:test'
import { AbilityInstanceManager } from '../ability-instance-manager'
import type { Ability } from '../../types'

describe('AbilityInstanceManager', () => {
  let manager: AbilityInstanceManager
  
  const mockAbility: Ability = {
    name: 'test-ability',
    description: 'Test ability',
    triggers: [{ pattern: 'test' }],
    timeout: 5000
  }
  
  const mockWorkflowAbility: Ability = {
    name: 'test-workflow',
    description: 'Test workflow ability',
    triggers: [{ pattern: 'workflow' }],
    timeout: 5000,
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
    manager = new AbilityInstanceManager({
      maxInstancesPerSession: 1,
      defaultTimeout: 5000,
      cleanupInterval: 60000 // Don't auto-cleanup during tests
    })
  })
  
  afterEach(() => {
    manager.stopCleanup()
    manager.clear()
  })
  
  describe('activate()', () => {
    it('should activate a new instance', () => {
      const instance = manager.activate(
        'session-1',
        mockAbility,
        'test message',
        { param1: 'value1' }
      )
      
      expect(instance.id).toBeDefined()
      expect(instance.sessionId).toBe('session-1')
      expect(instance.ability.name).toBe('test-ability')
      expect(instance.status).toBe('active')
      expect(instance.context.userMessage).toBe('test message')
      expect(instance.context.extractedParams).toEqual({ param1: 'value1' })
      expect(instance.activatedAt).toBeDefined()
      expect(instance.expiresAt).toBeDefined()
      expect(instance.expiresAt).toBeGreaterThan(instance.activatedAt)
    })
    
    it('should initialize workflow state for workflow abilities', () => {
      const instance = manager.activate(
        'session-1',
        mockWorkflowAbility,
        'test workflow'
      )
      
      expect(instance.workflow).toBeDefined()
      expect(instance.workflow?.currentStepIndex).toBe(0)
      expect(instance.workflow?.currentStepName).toBe('step-1')
      expect(instance.workflow?.totalSteps).toBe(3)
      expect(instance.workflow?.completedSteps).toEqual([])
      expect(instance.workflow?.failedSteps).toEqual([])
      expect(instance.workflow?.progress).toBe(0)
    })
    
    it('should enforce max instances per session', () => {
      manager.activate('session-1', mockAbility, 'test 1')
      
      expect(() => {
        manager.activate('session-1', mockAbility, 'test 2')
      }).toThrow(/already has 1 active instances/)
    })
    
    it('should allow multiple instances if max is increased', () => {
      const multiManager = new AbilityInstanceManager({
        maxInstancesPerSession: 2
      })
      
      const instance1 = multiManager.activate('session-1', mockAbility, 'test 1')
      const instance2 = multiManager.activate('session-1', mockAbility, 'test 2')
      
      expect(instance1.id).not.toBe(instance2.id)
      
      multiManager.stopCleanup()
    })
    
    it('should allow new instance after completing previous', () => {
      const instance1 = manager.activate('session-1', mockAbility, 'test 1')
      manager.complete(instance1.id)
      
      // Should allow new instance now
      const instance2 = manager.activate('session-1', mockAbility, 'test 2')
      expect(instance2.id).not.toBe(instance1.id)
    })
  })
  
  describe('getActive()', () => {
    it('should retrieve active instance', () => {
      const instance = manager.activate('session-1', mockAbility, 'test')
      const retrieved = manager.getActive('session-1')
      
      expect(retrieved).toBeDefined()
      expect(retrieved?.id).toBe(instance.id)
    })
    
    it('should return null if no active instance', () => {
      const retrieved = manager.getActive('session-1')
      expect(retrieved).toBeNull()
    })
    
    it('should return null after instance is completed', () => {
      const instance = manager.activate('session-1', mockAbility, 'test')
      manager.complete(instance.id)
      
      const retrieved = manager.getActive('session-1')
      expect(retrieved).toBeNull()
    })
    
    it('should return most recent active instance', () => {
      const multiManager = new AbilityInstanceManager({
        maxInstancesPerSession: 2
      })
      
      const instance1 = multiManager.activate('session-1', mockAbility, 'test 1')
      const instance2 = multiManager.activate('session-1', mockAbility, 'test 2')
      
      const active = multiManager.getActive('session-1')
      expect(active?.id).toBe(instance2.id)
      
      multiManager.stopCleanup()
    })
  })
  
  describe('getById()', () => {
    it('should retrieve instance by ID', () => {
      const instance = manager.activate('session-1', mockAbility, 'test')
      const retrieved = manager.getById(instance.id)
      
      expect(retrieved).toBeDefined()
      expect(retrieved?.id).toBe(instance.id)
    })
    
    it('should return null for non-existent ID', () => {
      const retrieved = manager.getById('non-existent-id')
      expect(retrieved).toBeNull()
    })
  })
  
  describe('complete()', () => {
    it('should complete an instance', () => {
      const instance = manager.activate('session-1', mockAbility, 'test')
      
      manager.complete(instance.id)
      
      const retrieved = manager.getById(instance.id)
      expect(retrieved?.status).toBe('completed')
      expect(retrieved?.completedAt).toBeDefined()
      expect(retrieved?.metrics?.duration).toBeDefined()
      expect(retrieved?.metrics?.duration).toBeGreaterThanOrEqual(0)
    })
    
    it('should throw error for non-existent instance', () => {
      expect(() => {
        manager.complete('non-existent-id')
      }).toThrow(/not found/)
    })
  })
  
  describe('cancel()', () => {
    it('should cancel an instance', () => {
      const instance = manager.activate('session-1', mockAbility, 'test')
      
      manager.cancel(instance.id)
      
      const retrieved = manager.getById(instance.id)
      expect(retrieved?.status).toBe('cancelled')
      expect(retrieved?.completedAt).toBeDefined()
      expect(retrieved?.metrics?.duration).toBeDefined()
    })
    
    it('should throw error for non-existent instance', () => {
      expect(() => {
        manager.cancel('non-existent-id')
      }).toThrow(/not found/)
    })
  })
  
  describe('fail()', () => {
    it('should fail an instance with error message', () => {
      const instance = manager.activate('session-1', mockAbility, 'test')
      
      manager.fail(instance.id, 'Test error')
      
      const retrieved = manager.getById(instance.id)
      expect(retrieved?.status).toBe('failed')
      expect(retrieved?.completedAt).toBeDefined()
      expect(retrieved?.metrics?.error).toBe('Test error')
      expect(retrieved?.metrics?.duration).toBeDefined()
    })
    
    it('should throw error for non-existent instance', () => {
      expect(() => {
        manager.fail('non-existent-id', 'error')
      }).toThrow(/not found/)
    })
  })
  
  describe('updateWorkflow()', () => {
    it('should update workflow progress', () => {
      const instance = manager.activate('session-1', mockWorkflowAbility, 'test')
      
      manager.updateWorkflow(instance.id, {
        currentStepIndex: 1,
        completedSteps: ['step-1']
      })
      
      const updated = manager.getById(instance.id)
      expect(updated?.workflow?.currentStepIndex).toBe(1)
      expect(updated?.workflow?.currentStepName).toBe('step-2')
      expect(updated?.workflow?.completedSteps).toEqual(['step-1'])
      expect(updated?.workflow?.progress).toBe(33) // 1/3 = 33%
    })
    
    it('should calculate progress correctly', () => {
      const instance = manager.activate('session-1', mockWorkflowAbility, 'test')
      
      // Complete step 1
      manager.updateWorkflow(instance.id, {
        currentStepIndex: 1,
        completedSteps: ['step-1']
      })
      expect(manager.getById(instance.id)?.workflow?.progress).toBe(33)
      
      // Complete step 2
      manager.updateWorkflow(instance.id, {
        currentStepIndex: 2,
        completedSteps: ['step-1', 'step-2']
      })
      expect(manager.getById(instance.id)?.workflow?.progress).toBe(67)
      
      // Complete step 3
      manager.updateWorkflow(instance.id, {
        completedSteps: ['step-1', 'step-2', 'step-3']
      })
      expect(manager.getById(instance.id)?.workflow?.progress).toBe(100)
    })
    
    it('should throw error for non-workflow instance', () => {
      const instance = manager.activate('session-1', mockAbility, 'test')
      
      expect(() => {
        manager.updateWorkflow(instance.id, { currentStepIndex: 1 })
      }).toThrow(/has no workflow/)
    })
  })
  
  describe('cleanup()', () => {
    it('should cleanup expired instances', async () => {
      const shortManager = new AbilityInstanceManager({
        defaultTimeout: 100 // 100ms
      })
      
      // Use ability without timeout so it uses defaultTimeout
      const abilityNoTimeout: Ability = {
        name: 'test-ability',
        description: 'Test ability',
        triggers: [{ pattern: 'test' }]
      }
      
      shortManager.activate('session-1', abilityNoTimeout, 'test')
      
      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 150))
      
      const cleaned = shortManager.cleanup()
      expect(cleaned).toBe(1)
      
      const instance = shortManager.getActive('session-1')
      expect(instance).toBeNull() // Should be marked as failed
      
      const byId = shortManager.getAllForSession('session-1')[0]
      expect(byId.status).toBe('failed')
      expect(byId.metrics?.error).toBe('Timeout')
      
      shortManager.stopCleanup()
    })
    
    it('should not cleanup active instances within timeout', () => {
      manager.activate('session-1', mockAbility, 'test')
      
      const cleaned = manager.cleanup()
      expect(cleaned).toBe(0)
      
      const instance = manager.getActive('session-1')
      expect(instance).not.toBeNull()
      expect(instance?.status).toBe('active')
    })
    
    it('should keep last 10 inactive instances per session', () => {
      // Create 15 instances and complete them
      for (let i = 0; i < 15; i++) {
        const instance = manager.activate('session-1', mockAbility, `test ${i}`)
        manager.complete(instance.id)
      }
      
      manager.cleanup()
      
      const instances = manager.getAllForSession('session-1')
      expect(instances.length).toBe(10) // Should keep only last 10
    })
  })
  
  describe('getAllForSession()', () => {
    it('should return all instances for a session', () => {
      const multiManager = new AbilityInstanceManager({
        maxInstancesPerSession: 3
      })
      
      multiManager.activate('session-1', mockAbility, 'test 1')
      multiManager.activate('session-1', mockAbility, 'test 2')
      multiManager.activate('session-1', mockAbility, 'test 3')
      
      const instances = multiManager.getAllForSession('session-1')
      expect(instances.length).toBe(3)
      
      multiManager.stopCleanup()
    })
    
    it('should return empty array for non-existent session', () => {
      const instances = manager.getAllForSession('non-existent')
      expect(instances).toEqual([])
    })
  })
  
  describe('getStats()', () => {
    it('should return correct statistics', () => {
      manager.activate('session-1', mockAbility, 'test 1')
      manager.activate('session-2', mockAbility, 'test 2')
      
      const stats = manager.getStats()
      
      expect(stats.totalSessions).toBe(2)
      expect(stats.totalInstances).toBe(2)
      expect(stats.activeInstances).toBe(2)
      expect(stats.completedInstances).toBe(0)
      expect(stats.failedInstances).toBe(0)
      expect(stats.cancelledInstances).toBe(0)
    })
    
    it('should track different statuses', () => {
      const instance1 = manager.activate('session-1', mockAbility, 'test 1')
      manager.complete(instance1.id)
      
      const instance2 = manager.activate('session-2', mockAbility, 'test 2')
      manager.fail(instance2.id, 'error')
      
      const instance3 = manager.activate('session-3', mockAbility, 'test 3')
      manager.cancel(instance3.id)
      
      manager.activate('session-4', mockAbility, 'test 4')
      
      const stats = manager.getStats()
      
      expect(stats.totalSessions).toBe(4)
      expect(stats.totalInstances).toBe(4)
      expect(stats.activeInstances).toBe(1)
      expect(stats.completedInstances).toBe(1)
      expect(stats.failedInstances).toBe(1)
      expect(stats.cancelledInstances).toBe(1)
    })
  })
})
