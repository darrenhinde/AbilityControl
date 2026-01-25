/**
 * Parsers
 * 
 * Pure parsing functions with no side effects.
 * All functions are stateless and deterministic.
 */

import type { LogEntry } from '../types/log.types.js'

/**
 * Parse a single log line
 * 
 * Format: [timestamp] [level] message
 * Example: [2026-01-25T02:51:26.107Z] [INFO] 🎯 ABILITY DETECTED: explore-codebase
 * 
 * @param line - Log line to parse
 * @returns Parsed log entry or null if invalid format
 */
export function parseLogLine(line: string): LogEntry | null {
  if (!line || line.trim() === '') {
    return null
  }
  
  // Match: [timestamp] [level] message
  const match = line.match(/^\[(.*?)\] \[(.*?)\] (.+)$/)
  if (!match) {
    return null
  }
  
  const [, timestamp, level, message] = match
  
  return {
    timestamp: timestamp.trim(),
    level: level.trim(),
    message: message.trim()
  }
}

/**
 * Parse log file content into entries
 * 
 * Handles multi-line log entries and JSON data.
 * 
 * @param content - Log file content
 * @returns Array of parsed log entries
 */
export function parseLogFile(content: string): LogEntry[] {
  const lines = content.split('\n')
  const entries: LogEntry[] = []
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    
    // Check if this is a log entry line
    const match = line.match(/^\[(.*?)\] \[(.*?)\] (.+)$/)
    if (match) {
      const [, timestamp, level, message] = match
      
      // Check if next lines contain JSON data
      let data: unknown = undefined
      const jsonLines: string[] = []
      let j = i + 1
      
      // Collect potential JSON lines (lines that don't start with [timestamp])
      while (j < lines.length && !lines[j].match(/^\[.*?\] \[.*?\]/)) {
        const nextLine = lines[j].trim()
        if (nextLine) {
          jsonLines.push(nextLine)
        }
        j++
      }
      
      // Try to parse collected lines as JSON
      if (jsonLines.length > 0) {
        const jsonStr = jsonLines.join('\n')
        try {
          data = JSON.parse(jsonStr)
        } catch {
          // Not valid JSON, ignore
        }
      }
      
      entries.push({ 
        timestamp: timestamp.trim(), 
        level: level.trim(), 
        message: message.trim(), 
        data 
      })
    }
  }
  
  return entries
}

/**
 * Parse JSON safely
 * 
 * @param text - JSON string to parse
 * @returns Parsed object or null if invalid
 */
export function parseJSON<T = unknown>(text: string): T | null {
  try {
    return JSON.parse(text) as T
  } catch {
    return null
  }
}

/**
 * Parse confidence from string
 * 
 * Handles both decimal (0.95) and percentage (95%) formats
 * 
 * @param value - Confidence value as string
 * @returns Confidence as number (0-1) or null if invalid
 */
export function parseConfidence(value: string): number | null {
  const trimmed = value.trim()
  
  // Handle percentage format (e.g., "95%")
  if (trimmed.endsWith('%')) {
    const percentage = parseFloat(trimmed.replace('%', ''))
    if (isNaN(percentage)) return null
    return percentage / 100
  }
  
  // Handle decimal format (e.g., "0.95")
  const decimal = parseFloat(trimmed)
  if (isNaN(decimal)) return null
  
  // Ensure value is between 0 and 1
  if (decimal < 0 || decimal > 1) return null
  
  return decimal
}

/**
 * Parse timestamp to Date
 * 
 * @param timestamp - ISO timestamp string
 * @returns Date object or null if invalid
 */
export function parseTimestamp(timestamp: string): Date | null {
  try {
    const date = new Date(timestamp)
    if (isNaN(date.getTime())) return null
    return date
  } catch {
    return null
  }
}

/**
 * Extract ability name from log message
 * 
 * Looks for patterns like:
 * - "ABILITY DETECTED: ability-name"
 * - "🎯 ABILITY DETECTED: ability-name"
 * - "Ability: ability-name"
 * 
 * @param message - Log message
 * @returns Ability name or null if not found
 */
export function extractAbilityName(message: string): string | null {
  // Pattern 1: "ABILITY DETECTED: ability-name"
  const match1 = message.match(/ABILITY DETECTED:\s*([a-z0-9-]+)/i)
  if (match1) return match1[1]
  
  // Pattern 2: "Ability: ability-name"
  const match2 = message.match(/Ability:\s*([a-z0-9-]+)/i)
  if (match2) return match2[1]
  
  return null
}

/**
 * Extract confidence from log message
 * 
 * Looks for patterns like:
 * - "confidence: 0.95"
 * - "confidence: 95%"
 * - "conf: 0.95"
 * 
 * @param message - Log message
 * @returns Confidence value (0-1) or null if not found
 */
export function extractConfidence(message: string): number | null {
  // Pattern: "confidence: 0.95" or "confidence: 95%"
  const match = message.match(/conf(?:idence)?:\s*([\d.]+%?)/i)
  if (!match) return null
  
  return parseConfidence(match[1])
}
