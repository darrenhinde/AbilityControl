/**
 * Log Types
 * 
 * Type definitions for log parsing and analysis.
 */

/**
 * Log level
 */
export type LogLevel = 'info' | 'warn' | 'error' | 'debug' | 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'

/**
 * Log entry from parsed log file
 */
export interface LogEntry {
  timestamp: string
  level: string
  message: string
  data?: unknown
}

/**
 * Event extracted from logs
 */
export interface LogEvent {
  type: string
  timestamp: string
  data?: unknown
}

/**
 * Log analysis result
 */
export interface LogAnalysis {
  /** Detected ability name (null if none detected) */
  detectedAbility: string | null
  
  /** Confidence score (0-1) */
  confidence: number
  
  /** Whether context was injected */
  contextInjected: boolean
  
  /** Tools mentioned in logs */
  toolsMentioned: string[]
  
  /** Constraints mentioned in logs */
  constraintsMentioned: string[]
  
  /** Hints mentioned in logs */
  hintsMentioned: string[]
  
  /** Errors found in logs */
  errors: string[]
  
  /** Events extracted from logs */
  events: LogEvent[]
  
  /** Raw log entries */
  rawEntries: LogEntry[]
}

/**
 * Log parsing options
 */
export interface LogParseOptions {
  /** Include raw entries in analysis */
  includeRawEntries?: boolean
  
  /** Filter by log level */
  filterLevel?: LogLevel
  
  /** Maximum entries to parse */
  maxEntries?: number
}

/**
 * Log reader options
 */
export interface LogReaderOptions {
  /** Encoding for file reading */
  encoding?: BufferEncoding
  
  /** Whether to validate session ID */
  validateSessionId?: boolean
}
