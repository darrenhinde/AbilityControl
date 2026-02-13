import type { 
  WorkflowStep, 
  HandlerContext, 
  ProgressTracker,
  ProgressUpdate
} from '@ability-control/shared'
import { join, resolve } from 'path'
import { existsSync, statSync } from 'fs'
import { stat } from 'fs/promises'

export interface HandlerModule {
  execute: (context: HandlerContext) => Promise<any>
}

export interface HandlerResult {
  success: boolean
  output?: any
  error?: string
  duration: number
}

interface CachedHandler {
  module: HandlerModule
  mtime: number // File modification time
}

/**
 * Handler execution system - loads and executes TypeScript handlers
 * 
 * Core responsibilities:
 * - Load handler modules from disk
 * - Execute handlers with proper context
 * - Enforce timeouts
 * - Handle errors gracefully
 * - Provide progress tracking
 * - Cache loaded handlers
 */
export class HandlerExecutor {
  private handlerCache: Map<string, CachedHandler> = new Map()
  private progressCallbacks: Map<string, (update: ProgressUpdate) => void> = new Map()
  private basePath: string
  
  constructor(basePath?: string) {
    this.basePath = basePath || join(process.cwd(), '.opencode', 'ability-control')
  }
  
  /**
   * Execute a handler
   */
  async execute(
    step: WorkflowStep,
    context: HandlerContext
  ): Promise<HandlerResult> {
    const timeout = step.timeout || 30000 // Default 30 seconds
    return this.executeWithTimeout(step, context, timeout)
  }
  
  /**
   * Execute handler with timeout
   */
  async executeWithTimeout(
    step: WorkflowStep,
    context: HandlerContext,
    timeout: number
  ): Promise<HandlerResult> {
    const startTime = Date.now()
    
    try {
      // Load handler
      if (!step.handler) {
        throw new Error(`Step ${step.name} has no handler defined`)
      }
      
      const handler = await this.loadHandler(step.handler)
      
      // Execute with timeout
      const result = await Promise.race([
        handler.execute(context),
        this.createTimeoutPromise(timeout, step.name)
      ])
      
      const duration = Date.now() - startTime
      
      return {
        success: true,
        output: result,
        duration
      }
    } catch (error) {
      const duration = Date.now() - startTime
      
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        duration
      }
    }
  }
  
  /**
   * Load handler module with security checks and cache invalidation
   */
  async loadHandler(handlerPath: string): Promise<HandlerModule> {
    // SECURITY: Validate path before resolving
    if (handlerPath.includes('..') || handlerPath.startsWith('/') || handlerPath.startsWith('\\')) {
      throw new Error(`Invalid handler path: ${handlerPath}. Path traversal detected.`)
    }
    
    // Resolve path
    const resolvedPath = this.resolveHandlerPath(handlerPath)
    
    // SECURITY: Verify resolved path is within base directory
    if (!resolvedPath.startsWith(this.basePath)) {
      throw new Error(`Handler path escapes base directory: ${handlerPath}`)
    }
    
    // SECURITY: Validate file extension
    if (!resolvedPath.endsWith('.ts') && !resolvedPath.endsWith('.js')) {
      throw new Error(`Invalid handler file type: ${handlerPath}. Only .ts and .js files are allowed.`)
    }
    
    if (!existsSync(resolvedPath)) {
      throw new Error(`Handler not found: ${handlerPath} (resolved: ${resolvedPath})`)
    }
    
    // Check if cached version is still valid (cache invalidation)
    const stats = await stat(resolvedPath)
    const cached = this.handlerCache.get(handlerPath)
    
    if (cached && cached.mtime === stats.mtimeMs) {
      return cached.module
    }
    
    // Load module
    try {
      // For ESM, we use cache busting with query parameter
      const cacheBustUrl = `${resolvedPath}?t=${Date.now()}`
      const module = await import(cacheBustUrl)
      
      if (!module.execute || typeof module.execute !== 'function') {
        throw new Error(`Handler ${handlerPath} must export an 'execute' function`)
      }
      
      const handler: HandlerModule = {
        execute: module.execute
      }
      
      // Cache with modification time
      this.handlerCache.set(handlerPath, {
        module: handler,
        mtime: stats.mtimeMs
      })
      
      return handler
    } catch (error) {
      throw new Error(`Failed to load handler ${handlerPath}: ${error}`)
    }
  }
  
  /**
   * Create progress tracker for handler
   */
  createProgressTracker(
    workflowId: string,
    stepName: string,
    onProgress?: (update: ProgressUpdate) => void
  ): ProgressTracker {
    const key = `${workflowId}:${stepName}`
    
    if (onProgress) {
      this.progressCallbacks.set(key, onProgress)
    }
    
    return {
      update: async (update: ProgressUpdate) => {
        const callback = this.progressCallbacks.get(key)
        if (callback) {
          callback(update)
        }
      }
    }
  }
  
  /**
   * Resolve handler path (relative to base directory)
   */
  private resolveHandlerPath(handlerPath: string): string {
    // Always resolve relative to base path (no absolute paths allowed)
    return resolve(this.basePath, handlerPath)
  }
  
  /**
   * Create timeout promise
   */
  private createTimeoutPromise(timeout: number, stepName: string): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error(`Step ${stepName} timed out after ${timeout}ms`))
      }, timeout)
    })
  }
  
  /**
   * Clear handler cache
   */
  clearCache(): void {
    this.handlerCache.clear()
  }
  
  /**
   * Clear progress callbacks
   */
  clearProgressCallbacks(): void {
    this.progressCallbacks.clear()
  }
}
