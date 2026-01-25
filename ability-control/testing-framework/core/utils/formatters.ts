/**
 * Formatters
 * 
 * Pure formatting functions for display and output.
 * All functions are stateless and deterministic.
 */

import { TEST_CONFIG, COLORS } from '../config.js'

/**
 * Format duration in human-readable format
 * 
 * @param ms - Duration in milliseconds
 * @returns Formatted duration string
 * 
 * @example
 * formatDuration(500)    // "500ms"
 * formatDuration(1500)   // "1.50s"
 * formatDuration(65000)  // "1m 5s"
 */
export function formatDuration(ms: number): string {
  if (ms < TEST_CONFIG.display.secondsThreshold) {
    return `${ms}ms`
  }
  
  if (ms < TEST_CONFIG.display.minuteThreshold) {
    return `${(ms / 1000).toFixed(2)}s`
  }
  
  const minutes = Math.floor(ms / TEST_CONFIG.display.minuteThreshold)
  const seconds = ((ms % TEST_CONFIG.display.minuteThreshold) / 1000).toFixed(0)
  return `${minutes}m ${seconds}s`
}

/**
 * Format percentage
 * 
 * @param value - Numerator
 * @param total - Denominator
 * @returns Formatted percentage string
 * 
 * @example
 * formatPercentage(3, 4)  // "75.0%"
 * formatPercentage(0, 0)  // "0%"
 */
export function formatPercentage(value: number, total: number): string {
  if (total === 0) return '0%'
  return `${((value / total) * 100).toFixed(1)}%`
}

/**
 * Format test name for display
 * 
 * Converts kebab-case to Title Case
 * 
 * @param name - Test name in kebab-case
 * @returns Formatted test name
 * 
 * @example
 * formatTestName("intent-detection-test")  // "Intent Detection Test"
 */
export function formatTestName(name: string): string {
  return name
    .replace(/-/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase())
}

/**
 * Truncate string to max length
 * 
 * @param str - String to truncate
 * @param maxLength - Maximum length (default from config)
 * @returns Truncated string with ellipsis if needed
 * 
 * @example
 * truncate("Long text here", 10)  // "Long te..."
 */
export function truncate(
  str: string, 
  maxLength: number = TEST_CONFIG.display.defaultTruncateLength
): string {
  if (str.length <= maxLength) return str
  return str.substring(0, maxLength - 3) + '...'
}

/**
 * Colorize text for terminal output
 * 
 * @param text - Text to colorize
 * @param color - Color name from COLORS constant
 * @returns Colorized text with ANSI codes
 * 
 * @example
 * colorize("Success", "green")  // "\x1b[32mSuccess\x1b[0m"
 */
export function colorize(text: string, color: keyof typeof COLORS): string {
  return `${COLORS[color]}${text}${COLORS.reset}`
}

/**
 * Format timestamp to readable string
 * 
 * @param timestamp - ISO timestamp string or Date
 * @returns Formatted timestamp
 * 
 * @example
 * formatTimestamp(new Date())  // "2026-01-25 14:30:45"
 */
export function formatTimestamp(timestamp: string | Date): string {
  const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp
  
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

/**
 * Format confidence score
 * 
 * @param confidence - Confidence value (0-1)
 * @returns Formatted confidence string
 * 
 * @example
 * formatConfidence(0.95)  // "95%"
 */
export function formatConfidence(confidence: number): string {
  return `${(confidence * 100).toFixed(0)}%`
}

/**
 * Format session ID for display
 * 
 * Truncates long session IDs for readability
 * 
 * @param sessionId - Full session ID
 * @param maxLength - Maximum length to display
 * @returns Formatted session ID
 * 
 * @example
 * formatSessionId("2026-01-25T14-30-45-123Z-test-name")  // "2026-01-25...test-name"
 */
export function formatSessionId(sessionId: string, maxLength: number = 30): string {
  if (sessionId.length <= maxLength) return sessionId
  
  const half = Math.floor((maxLength - 3) / 2)
  return `${sessionId.substring(0, half)}...${sessionId.substring(sessionId.length - half)}`
}

/**
 * Format file size in human-readable format
 * 
 * @param bytes - File size in bytes
 * @returns Formatted file size
 * 
 * @example
 * formatFileSize(1024)      // "1.0 KB"
 * formatFileSize(1048576)   // "1.0 MB"
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

/**
 * Format list as bullet points
 * 
 * @param items - List items
 * @param indent - Indentation level
 * @returns Formatted bullet list
 * 
 * @example
 * formatList(["item1", "item2"])  // "  • item1\n  • item2"
 */
export function formatList(items: string[], indent: number = 2): string {
  const prefix = ' '.repeat(indent) + '• '
  return items.map(item => `${prefix}${item}`).join('\n')
}

/**
 * Format key-value pairs
 * 
 * @param obj - Object with key-value pairs
 * @param indent - Indentation level
 * @returns Formatted key-value string
 * 
 * @example
 * formatKeyValue({ name: "test", status: "pass" })  // "  name: test\n  status: pass"
 */
export function formatKeyValue(obj: Record<string, unknown>, indent: number = 2): string {
  const prefix = ' '.repeat(indent)
  return Object.entries(obj)
    .map(([key, value]) => `${prefix}${key}: ${value}`)
    .join('\n')
}
