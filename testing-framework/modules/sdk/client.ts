/**
 * SDK Client Module
 * 
 * Type-safe wrapper around @opencode-ai/sdk for test session management.
 * 
 * REFACTORED FROM: utils/sdk-client.ts
 * IMPROVEMENTS:
 * - Replaced 'any' types with proper interfaces
 * - Uses centralized config (no magic numbers)
 * - Better error handling
 */

import { createOpencode, createOpencodeClient } from '@opencode-ai/sdk'
import type { 
  SDKClient, 
  SDKServer, 
  SessionData, 
  PromptResponseData,
  MessageData,
  ModelConfig
} from '../../core/types/sdk.types.js'
import { TEST_CONFIG } from '../../core/config.js'

/**
 * Test session options
 */
export interface TestSessionOptions {
  title: string
  cleanup?: boolean
}

/**
 * Prompt options for sending messages
 */
export interface PromptOptions {
  text: string
  noReply?: boolean
  model?: ModelConfig
}

/**
 * SDK client initialization options
 */
export interface SDKInitOptions {
  serverUrl?: string
  startServer?: boolean
}

/**
 * Test SDK Client
 * 
 * Manages SDK connections and test sessions with proper type safety.
 */
export class TestSDKClient {
  private client: SDKClient | null = null
  private server: SDKServer | null = null
  private activeSessions: Set<string> = new Set()
  private cleanupEnabled: boolean = true
  
  /**
   * Initialize SDK client
   * 
   * @param options - Initialization options
   */
  async initialize(options?: SDKInitOptions): Promise<void> {
    if (options?.startServer) {
      // Start both server and client
      const opencode = await createOpencode({
        hostname: TEST_CONFIG.sdk.defaultHostname,
        port: TEST_CONFIG.sdk.defaultPort
      })
      this.client = opencode.client as unknown as SDKClient
      this.server = opencode.server as unknown as SDKServer
    } else {
      // Connect to existing server
      this.client = createOpencodeClient({
        baseUrl: options?.serverUrl || TEST_CONFIG.sdk.defaultServerUrl
      }) as unknown as SDKClient
    }
  }
  
  /**
   * Ensure client is initialized
   */
  private ensureInitialized(): SDKClient {
    if (!this.client) {
      throw new Error('SDK client not initialized. Call initialize() first.')
    }
    return this.client
  }
  
  /**
   * Create a test session
   * 
   * @param options - Session options
   * @returns Session data
   */
  async createTestSession(options: TestSessionOptions): Promise<SessionData> {
    const client = this.ensureInitialized()
    
    const session = await client.session.create({
      body: { 
        title: `${TEST_CONFIG.test.sessionTitlePrefix} ${options.title}` 
      }
    })
    
    this.activeSessions.add(session.data.id)
    return session.data
  }
  
  /**
   * Send a prompt to a session
   * 
   * @param sessionId - Session ID
   * @param options - Prompt options
   * @returns Prompt response data
   */
  async sendPrompt(
    sessionId: string, 
    options: PromptOptions
  ): Promise<PromptResponseData> {
    const client = this.ensureInitialized()
    
    const result = await client.session.prompt({
      path: { id: sessionId },
      body: {
        model: options.model || TEST_CONFIG.sdk.defaultModel,
        parts: [{ type: 'text', text: options.text }],
        noReply: options.noReply ?? TEST_CONFIG.test.defaultNoReply
      }
    })
    
    return result.data
  }
  
  /**
   * Get session details
   * 
   * @param sessionId - Session ID
   * @returns Session data
   */
  async getSession(sessionId: string): Promise<SessionData> {
    const client = this.ensureInitialized()
    
    const result = await client.session.get({
      path: { id: sessionId }
    })
    return result.data
  }
  
  /**
   * Get session messages
   * 
   * @param sessionId - Session ID
   * @returns Array of messages
   */
  async getSessionMessages(sessionId: string): Promise<MessageData[]> {
    const client = this.ensureInitialized()
    
    const result = await client.session.messages({
      path: { id: sessionId }
    })
    return result.data
  }
  
  /**
   * Delete a session
   * 
   * @param sessionId - Session ID
   */
  async deleteSession(sessionId: string): Promise<void> {
    const client = this.ensureInitialized()
    
    await client.session.delete({
      path: { id: sessionId }
    })
    this.activeSessions.delete(sessionId)
  }
  
  /**
   * Cleanup all active test sessions
   */
  async cleanupAllSessions(): Promise<void> {
    if (!this.cleanupEnabled) {
      console.log('⚠️  Session cleanup disabled, keeping sessions for debugging')
      return
    }
    
    const sessionIds = Array.from(this.activeSessions)
    for (const sessionId of sessionIds) {
      try {
        await this.deleteSession(sessionId)
      } catch (error) {
        console.error(`Failed to cleanup session ${sessionId}:`, error)
      }
    }
    this.activeSessions.clear()
  }
  
  /**
   * Enable/disable automatic cleanup
   * 
   * @param enabled - Whether to enable cleanup
   */
  setCleanupEnabled(enabled: boolean): void {
    this.cleanupEnabled = enabled
  }
  
  /**
   * Get list of active sessions
   * 
   * @returns Array of session IDs
   */
  getActiveSessions(): string[] {
    return Array.from(this.activeSessions)
  }
  
  /**
   * Close server if started
   */
  async close(): Promise<void> {
    await this.cleanupAllSessions()
    
    if (this.server) {
      this.server.close()
    }
  }
  
  /**
   * Check server health
   * 
   * @returns True if server is healthy
   */
  async checkHealth(): Promise<boolean> {
    try {
      const client = this.ensureInitialized()
      const health = await client.global.health()
      return health.data.healthy
    } catch {
      return false
    }
  }
  
  /**
   * Wait for a condition with timeout
   * 
   * @param condition - Async condition to wait for
   * @param timeout - Timeout in milliseconds
   * @param interval - Polling interval in milliseconds
   */
  async waitFor(
    condition: () => Promise<boolean>,
    timeout: number = TEST_CONFIG.timing.defaultTimeout,
    interval: number = TEST_CONFIG.timing.pollingInterval
  ): Promise<void> {
    const startTime = Date.now()
    
    while (Date.now() - startTime < timeout) {
      if (await condition()) {
        return
      }
      await this.sleep(interval)
    }
    
    throw new Error(`Timeout waiting for condition after ${timeout}ms`)
  }
  
  /**
   * Sleep helper
   * 
   * @param ms - Milliseconds to sleep
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
