/**
 * Handler type definitions
 */

export interface HandlerContext {
  ability: Readonly<any> // Will be Ability type
  params: Record<string, any>
  client: any // Will be PluginClient type
  logger: Logger
  progress: ProgressTracker
}

export interface HandlerResult {
  success: boolean
  message: string
  data?: any
  error?: Error
}

export interface Logger {
  debug(message: string, ...args: any[]): void
  info(message: string, ...args: any[]): void
  warn(message: string, ...args: any[]): void
  error(message: string, ...args: any[]): void
}

export interface ProgressTracker {
  update(progress: ProgressUpdate): Promise<void>
}

export interface ProgressUpdate {
  step: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  message: string
  percentage?: number
}
