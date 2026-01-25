/**
 * SDK Client Wrapper
 * 
 * Wrapper around @opencode-ai/sdk for test session management
 */

import { createOpencode, createOpencodeClient } from '@opencode-ai/sdk'

export interface TestSessionOptions {
  title: string
  cleanup?: boolean
}

export interface PromptOptions {
  text: string
  noReply?: boolean
  model?: {
    providerID: string
    modelID: string
  }
}

export class TestSDKClient {
  private client: any
  private server: any
  private activeSessions: Set<string> = new Set()
  private cleanupEnabled: boolean = true
  
  /**
   * Initialize SDK client
   */
  async initialize(options?: { serverUrl?: string, startServer?: boolean }): Promise<void> {
    if (options?.startServer) {
      // Start both server and client
      const opencode = await createOpencode({
        hostname: "127.0.0.1",
        port: 4096
      })
      this.client = opencode.client
      this.server = opencode.server
    } else {
      // Connect to existing server
      this.client = createOpencodeClient({
        baseUrl: options?.serverUrl || "http://localhost:4096"
      })
    }
  }
  
  /**
   * Create a test session
   */
  async createTestSession(options: TestSessionOptions): Promise<any> {
    const session = await this.client.session.create({
      body: { title: `[TEST] ${options.title}` }
    })
    
    this.activeSessions.add(session.data.id)
    return session.data
  }
  
  /**
   * Send a prompt to a session
   */
  async sendPrompt(sessionId: string, options: PromptOptions): Promise<any> {
    const result = await this.client.session.prompt({
      path: { id: sessionId },
      body: {
        model: options.model || {
          providerID: "anthropic",
          modelID: "claude-3-5-sonnet-20241022"
        },
        parts: [{ type: "text", text: options.text }],
        noReply: options.noReply ?? true  // Default to true for tests
      }
    })
    
    return result.data
  }
  
  /**
   * Get session details
   */
  async getSession(sessionId: string): Promise<any> {
    const result = await this.client.session.get({
      path: { id: sessionId }
    })
    return result.data
  }
  
  /**
   * Get session messages
   */
  async getSessionMessages(sessionId: string): Promise<any[]> {
    const result = await this.client.session.messages({
      path: { id: sessionId }
    })
    return result.data
  }
  
  /**
   * Delete a session
   */
  async deleteSession(sessionId: string): Promise<void> {
    await this.client.session.delete({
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
   */
  setCleanupEnabled(enabled: boolean): void {
    this.cleanupEnabled = enabled
  }
  
  /**
   * Get list of active sessions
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
   */
  async checkHealth(): Promise<boolean> {
    try {
      const health = await this.client.global.health()
      return health.data.healthy
    } catch {
      return false
    }
  }
  
  /**
   * Wait for a condition with timeout
   */
  async waitFor(
    condition: () => Promise<boolean>,
    timeout: number = 5000,
    interval: number = 100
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
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
