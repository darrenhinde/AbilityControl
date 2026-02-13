/**
 * AbilityInstanceManager - Manages ability instances per session
 * 
 * Responsibilities:
 * - Create instances when abilities are detected
 * - Store instances per session (isolated)
 * - Retrieve active instance for a session
 * - Complete/cancel/fail instances
 * - Auto-cleanup expired instances
 * - Track workflow progress
 */

import type { Ability } from '../types'
import type { AbilityInstance, InstanceStatus, InstanceManagerConfig } from './types'
import type { AbilityControlLogger } from '../logger'
import { randomUUID } from 'crypto'

export class AbilityInstanceManager {
  private instances: Map<string, AbilityInstance[]> = new Map()
  private cleanupTimer: NodeJS.Timeout | null = null
  private config: InstanceManagerConfig
  private logger?: AbilityControlLogger
  
  constructor(
    config: Partial<InstanceManagerConfig> = {},
    logger?: AbilityControlLogger
  ) {
    this.config = {
      maxInstancesPerSession: config.maxInstancesPerSession ?? 1,
      defaultTimeout: config.defaultTimeout ?? 300000, // 5 minutes
      cleanupInterval: config.cleanupInterval ?? 60000, // 1 minute
      persistToDisk: config.persistToDisk ?? false
    }
    this.logger = logger
    
    // Start auto-cleanup timer
    this.startCleanup()
  }
  
  /**
   * Activate a new ability instance
   * 
   * @param sessionId - OpenCode session ID
   * @param ability - Ability definition
   * @param userMessage - Original user message
   * @param extractedParams - Parameters extracted from regex
   * @returns Created instance
   * @throws Error if session already has max instances
   */
  activate(
    sessionId: string,
    ability: Ability,
    userMessage: string,
    extractedParams: Record<string, any> = {}
  ): AbilityInstance {
    // Check if session already has max instances
    const existing = this.instances.get(sessionId) || []
    const activeCount = existing.filter(i => i.status === 'active').length
    
    if (activeCount >= this.config.maxInstancesPerSession) {
      throw new Error(
        `Session ${sessionId} already has ${activeCount} active instances (max: ${this.config.maxInstancesPerSession})`
      )
    }
    
    // Create new instance
    const now = Date.now()
    const timeout = ability.timeout ?? this.config.defaultTimeout
    
    const instance: AbilityInstance = {
      id: randomUUID(),
      sessionId,
      ability,
      status: 'active',
      activatedAt: now,
      expiresAt: now + timeout,
      context: {
        userMessage,
        extractedParams
      }
    }
    
    // Initialize workflow state if ability has workflow
    if (ability.workflow) {
      instance.workflow = {
        currentStepIndex: 0,
        currentStepName: ability.workflow.steps[0]?.name || 'unknown',
        totalSteps: ability.workflow.steps.length,
        completedSteps: [],
        failedSteps: [],
        progress: 0
      }
    }
    
    // Store instance
    if (!this.instances.has(sessionId)) {
      this.instances.set(sessionId, [])
    }
    this.instances.get(sessionId)!.push(instance)
    
    return instance
  }
  
  /**
   * Get active instance for a session
   * Returns the most recently activated instance
   * 
   * @param sessionId - OpenCode session ID
   * @returns Active instance or null
   */
  getActive(sessionId: string): AbilityInstance | null {
    const instances = this.instances.get(sessionId) || []
    const active = instances.filter(i => i.status === 'active')
    
    // Return most recent
    return active.length > 0 ? active[active.length - 1] : null
  }
  
  /**
   * Get instance by ID
   * 
   * @param instanceId - Instance UUID
   * @param sessionId - Optional session ID for session-aware lookup (recommended for security)
   * @returns Instance or null
   */
  getById(instanceId: string, sessionId?: string): AbilityInstance | null {
    if (sessionId) {
      // Session-aware lookup (secure)
      const instances = this.instances.get(sessionId) || []
      return instances.find(i => i.id === instanceId) || null
    }
    
    // Global lookup (use with caution - searches all sessions)
    for (const instances of this.instances.values()) {
      const found = instances.find(i => i.id === instanceId)
      if (found) return found
    }
    return null
  }
  
  /**
   * Complete an instance
   * 
   * @param instanceId - Instance UUID
   * @param sessionId - Optional session ID for session-aware lookup (recommended)
   * @throws Error if instance not found or session mismatch
   */
  complete(instanceId: string, sessionId?: string): void {
    const instance = this.getById(instanceId, sessionId)
    if (!instance) {
      const msg = sessionId 
        ? `Instance ${instanceId} not found in session ${sessionId}`
        : `Instance ${instanceId} not found`
      throw new Error(msg)
    }
    
    // Verify session match if sessionId provided
    if (sessionId && instance.sessionId !== sessionId) {
      throw new Error(
        `Session mismatch for instance ${instanceId}: expected ${sessionId}, got ${instance.sessionId}`
      )
    }
    
    instance.status = 'completed'
    instance.completedAt = Date.now()
    
    // Calculate duration
    if (!instance.metrics) {
      instance.metrics = {}
    }
    instance.metrics.duration = instance.completedAt - instance.activatedAt
  }
  
  /**
   * Cancel an instance
   * 
   * @param instanceId - Instance UUID
   * @param sessionId - Optional session ID for session-aware lookup (recommended)
   * @throws Error if instance not found or session mismatch
   */
  cancel(instanceId: string, sessionId?: string): void {
    const instance = this.getById(instanceId, sessionId)
    if (!instance) {
      const msg = sessionId 
        ? `Instance ${instanceId} not found in session ${sessionId}`
        : `Instance ${instanceId} not found`
      throw new Error(msg)
    }
    
    // Verify session match if sessionId provided
    if (sessionId && instance.sessionId !== sessionId) {
      throw new Error(
        `Session mismatch for instance ${instanceId}: expected ${sessionId}, got ${instance.sessionId}`
      )
    }
    
    instance.status = 'cancelled'
    instance.completedAt = Date.now()
    
    // Calculate duration
    if (!instance.metrics) {
      instance.metrics = {}
    }
    instance.metrics.duration = instance.completedAt - instance.activatedAt
  }
  
  /**
   * Fail an instance
   * 
   * @param instanceId - Instance UUID
   * @param error - Error message
   * @param sessionId - Optional session ID for session-aware lookup (recommended)
   * @throws Error if instance not found or session mismatch
   */
  fail(instanceId: string, error: string, sessionId?: string): void {
    const instance = this.getById(instanceId, sessionId)
    if (!instance) {
      const msg = sessionId 
        ? `Instance ${instanceId} not found in session ${sessionId}`
        : `Instance ${instanceId} not found`
      throw new Error(msg)
    }
    
    // Verify session match if sessionId provided
    if (sessionId && instance.sessionId !== sessionId) {
      throw new Error(
        `Session mismatch for instance ${instanceId}: expected ${sessionId}, got ${instance.sessionId}`
      )
    }
    
    instance.status = 'failed'
    instance.completedAt = Date.now()
    
    // Store error in metrics
    if (!instance.metrics) {
      instance.metrics = {}
    }
    instance.metrics.error = error
    instance.metrics.duration = instance.completedAt - instance.activatedAt
  }
  
  /**
   * Update workflow progress
   * 
   * @param instanceId - Instance UUID
   * @param update - Workflow update
   * @param sessionId - Optional session ID for session-aware lookup (recommended)
   * @throws Error if instance not found, has no workflow, or session mismatch
   */
  updateWorkflow(
    instanceId: string,
    update: {
      currentStepIndex?: number
      completedSteps?: string[]
      failedSteps?: string[]
    },
    sessionId?: string
  ): void {
    const instance = this.getById(instanceId, sessionId)
    if (!instance) {
      const msg = sessionId 
        ? `Instance ${instanceId} not found in session ${sessionId}`
        : `Instance ${instanceId} not found`
      throw new Error(msg)
    }
    
    // Verify session match if sessionId provided
    if (sessionId && instance.sessionId !== sessionId) {
      throw new Error(
        `Session mismatch for instance ${instanceId}: expected ${sessionId}, got ${instance.sessionId}`
      )
    }
    
    if (!instance.workflow) {
      throw new Error(`Instance ${instanceId} has no workflow`)
    }
    
    if (update.currentStepIndex !== undefined) {
      // Validate step index bounds
      const totalSteps = instance.ability.workflow?.steps.length || 0
      if (update.currentStepIndex < 0 || update.currentStepIndex >= totalSteps) {
        throw new Error(
          `Invalid step index ${update.currentStepIndex} (total steps: ${totalSteps})`
        )
      }
      
      instance.workflow.currentStepIndex = update.currentStepIndex
      instance.workflow.currentStepName = 
        instance.ability.workflow?.steps[update.currentStepIndex]?.name || 'unknown'
    }
    
    if (update.completedSteps) {
      instance.workflow.completedSteps = update.completedSteps
    }
    
    if (update.failedSteps) {
      instance.workflow.failedSteps = update.failedSteps
    }
    
    // Update progress
    instance.workflow.progress = Math.round(
      (instance.workflow.completedSteps.length / instance.workflow.totalSteps) * 100
    )
  }
  
  /**
   * Cleanup expired instances
   * 
   * @returns Number of instances cleaned up
   */
  cleanup(): number {
    const now = Date.now()
    let cleaned = 0
    
    for (const [sessionId, instances] of this.instances.entries()) {
      // Mark expired active instances as failed
      for (const instance of instances) {
        if (instance.status === 'active' && now > instance.expiresAt) {
          instance.status = 'failed'
          instance.completedAt = now
          if (!instance.metrics) {
            instance.metrics = {}
          }
          instance.metrics.error = 'Timeout'
          instance.metrics.duration = instance.completedAt - instance.activatedAt
          cleaned++
        }
      }
      
      // Remove old completed/failed/cancelled instances (keep last 10 per session)
      const inactive = instances.filter(i => i.status !== 'active')
      if (inactive.length > 10) {
        // Sort by completedAt (oldest first)
        inactive.sort((a, b) => (a.completedAt || 0) - (b.completedAt || 0))
        
        // Keep only the last 10 inactive instances
        const toKeep = new Set(inactive.slice(-10))
        
        // Filter instances array to keep active + last 10 inactive
        // This avoids array mutation during iteration
        const filtered = instances.filter(i => 
          i.status === 'active' || toKeep.has(i)
        )
        
        // Replace the array in the map
        this.instances.set(sessionId, filtered)
      }
      
      // Remove session if no instances
      if (instances.length === 0) {
        this.instances.delete(sessionId)
      }
    }
    
    return cleaned
  }
  
  /**
   * Start auto-cleanup timer
   */
  private startCleanup(): void {
    this.cleanupTimer = setInterval(() => {
      const cleaned = this.cleanup()
      if (cleaned > 0) {
        if (this.logger) {
          this.logger.log('info', `Cleaned up ${cleaned} expired instances`, {
            count: cleaned
          }).catch(() => {})
        }
      }
    }, this.config.cleanupInterval)
  }
  
  /**
   * Stop auto-cleanup timer
   */
  stopCleanup(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
  }
  
  /**
   * Get all instances for a session
   * 
   * @param sessionId - OpenCode session ID
   * @returns Array of instances
   */
  getAllForSession(sessionId: string): AbilityInstance[] {
    return this.instances.get(sessionId) || []
  }
  
  /**
   * Get statistics
   * 
   * @returns Statistics object
   */
  getStats(): {
    totalSessions: number
    totalInstances: number
    activeInstances: number
    completedInstances: number
    failedInstances: number
    cancelledInstances: number
  } {
    let totalInstances = 0
    let activeInstances = 0
    let completedInstances = 0
    let failedInstances = 0
    let cancelledInstances = 0
    
    for (const instances of this.instances.values()) {
      totalInstances += instances.length
      for (const instance of instances) {
        if (instance.status === 'active') activeInstances++
        if (instance.status === 'completed') completedInstances++
        if (instance.status === 'failed') failedInstances++
        if (instance.status === 'cancelled') cancelledInstances++
      }
    }
    
    return {
      totalSessions: this.instances.size,
      totalInstances,
      activeInstances,
      completedInstances,
      failedInstances,
      cancelledInstances
    }
  }
  
  /**
   * Clear all instances (for testing)
   */
  clear(): void {
    this.instances.clear()
  }
}
