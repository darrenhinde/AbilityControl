/**
 * SDK Types
 * 
 * Type definitions for OpenCode SDK client.
 * Replaces 'any' types with proper TypeScript interfaces.
 */

/**
 * Model configuration
 */
export interface ModelConfig {
  providerID: string
  modelID: string
}

/**
 * Message part types
 */
export type MessagePartType = 'text' | 'image' | 'tool_use' | 'tool_result'

/**
 * Text message part
 */
export interface TextMessagePart {
  type: 'text'
  text: string
}

/**
 * Generic message part
 */
export interface MessagePart {
  type: MessagePartType
  text?: string
  [key: string]: unknown
}

/**
 * Session data
 */
export interface SessionData {
  id: string
  title: string
  createdAt?: string
  updatedAt?: string
  [key: string]: unknown
}

/**
 * Session response
 */
export interface SessionResponse {
  data: SessionData
}

/**
 * Create session options
 */
export interface CreateSessionOptions {
  body: {
    title: string
  }
}

/**
 * Prompt request body
 */
export interface PromptRequestBody {
  model: ModelConfig
  parts: MessagePart[]
  noReply?: boolean
}

/**
 * Prompt options
 */
export interface PromptOptions {
  path: {
    id: string
  }
  body: PromptRequestBody
}

/**
 * Prompt response data
 */
export interface PromptResponseData {
  id: string
  sessionId: string
  [key: string]: unknown
}

/**
 * Prompt response
 */
export interface PromptResponse {
  data: PromptResponseData
}

/**
 * Get session options
 */
export interface GetSessionOptions {
  path: {
    id: string
  }
}

/**
 * Messages options
 */
export interface MessagesOptions {
  path: {
    id: string
  }
}

/**
 * Message data
 */
export interface MessageData {
  id: string
  role: 'user' | 'assistant' | 'system'
  parts: MessagePart[]
  createdAt?: string
  [key: string]: unknown
}

/**
 * Messages response
 */
export interface MessagesResponse {
  data: MessageData[]
}

/**
 * Delete session options
 */
export interface DeleteSessionOptions {
  path: {
    id: string
  }
}

/**
 * Health response data
 */
export interface HealthResponseData {
  healthy: boolean
  [key: string]: unknown
}

/**
 * Health response
 */
export interface HealthResponse {
  data: HealthResponseData
}

/**
 * SDK Client interface
 * 
 * Replaces 'any' type with proper interface.
 */
export interface SDKClient {
  session: {
    create: (options: CreateSessionOptions) => Promise<SessionResponse>
    prompt: (options: PromptOptions) => Promise<PromptResponse>
    get: (options: GetSessionOptions) => Promise<SessionResponse>
    messages: (options: MessagesOptions) => Promise<MessagesResponse>
    delete: (options: DeleteSessionOptions) => Promise<void>
  }
  global: {
    health: () => Promise<HealthResponse>
  }
}

/**
 * SDK Server interface
 * 
 * Replaces 'any' type with proper interface.
 */
export interface SDKServer {
  close: () => void
}

/**
 * OpenCode instance (server + client)
 */
export interface OpencodeInstance {
  client: SDKClient
  server: SDKServer
}
