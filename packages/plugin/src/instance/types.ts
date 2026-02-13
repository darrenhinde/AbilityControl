/**
 * Ability instance types
 * 
 * These types define the structure of ability instances, which represent
 * active ability executions with full lifecycle tracking.
 */

import type { Ability } from '../types'

/**
 * Instance status lifecycle
 * - active: Currently executing
 * - completed: Successfully finished
 * - cancelled: User cancelled
 * - failed: Error or timeout
 */
export type InstanceStatus = 'active' | 'completed' | 'cancelled' | 'failed'

/**
 * Ability instance - represents a single activation of an ability
 * 
 * Each time an ability is detected and activated, a new instance is created.
 * Instances are isolated per session and track the full lifecycle.
 */
export interface AbilityInstance {
  // Identity
  id: string                    // Unique instance ID (UUID)
  sessionId: string             // OpenCode session ID
  
  // Ability reference
  ability: Ability              // The ability definition
  
  // Lifecycle
  status: InstanceStatus        // Current status
  activatedAt: number           // Timestamp when activated (ms)
  expiresAt: number             // Timestamp when expires (ms)
  completedAt?: number          // Timestamp when completed (ms)
  
  // Context
  context: {
    userMessage: string         // Original user message that triggered ability
    extractedParams: Record<string, any>  // Regex-extracted parameters
    llmReasoning?: string       // LLM validation reasoning (Phase 1.5)
  }
  
  // Workflow state (if workflow ability)
  workflow?: {
    currentStepIndex: number    // Current step (0-based)
    currentStepName: string     // Current step name
    totalSteps: number          // Total steps in workflow
    completedSteps: string[]    // Completed step names
    failedSteps: string[]       // Failed step names
    progress: number            // 0-100 percentage
  }
  
  // Metrics
  metrics?: {
    duration?: number           // Execution duration (ms)
    tokensUsed?: number         // Tokens consumed (future)
    filesModified?: number      // Files modified (future)
    error?: string              // Error message if failed
  }
}

/**
 * Configuration for AbilityInstanceManager
 */
export interface InstanceManagerConfig {
  maxInstancesPerSession: number  // Max concurrent instances per session (default: 1)
  defaultTimeout: number          // Default timeout in ms (default: 300000 = 5 min)
  cleanupInterval: number         // Cleanup interval in ms (default: 60000 = 1 min)
  persistToDisk: boolean          // Persist instances to disk (default: false)
}
