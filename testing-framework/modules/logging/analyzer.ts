/**
 * Log Analyzer
 * 
 * Pure business logic for analyzing log entries.
 * Extracts test-relevant information from parsed logs.
 */

import type { LogEntry, LogAnalysis, LogEvent } from '../../core/types/log.types.js'
import { extractAbilityName, extractConfidence, parseConfidence } from '../../core/utils/parsers.js'

/**
 * Analyze log entries to extract test-relevant information
 * 
 * Pure function - no side effects, no file I/O.
 * 
 * @param entries - Parsed log entries
 * @returns Analysis result with detected abilities, context, etc.
 */
export function analyzeLogEntries(entries: LogEntry[]): LogAnalysis {
  const analysis: LogAnalysis = {
    detectedAbility: null,
    confidence: 0,
    contextInjected: false,
    toolsMentioned: [],
    constraintsMentioned: [],
    hintsMentioned: [],
    errors: [],
    events: [],
    rawEntries: entries
  }
  
  for (const entry of entries) {
    // Detect ability detection
    if (entry.message.includes('🎯 ABILITY DETECTED') || 
        entry.message.includes('ABILITY DETECTED')) {
      
      // Try to extract from data first
      if (entry.data && typeof entry.data === 'object') {
        const data = entry.data as Record<string, unknown>
        
        if (data.ability && typeof data.ability === 'string') {
          analysis.detectedAbility = data.ability
        }
        
        if (data.confidence) {
          const confStr = String(data.confidence)
          const parsed = parseConfidence(confStr)
          if (parsed !== null) {
            analysis.confidence = parsed
          }
        }
      }
      
      // Fallback: extract from message
      if (!analysis.detectedAbility) {
        const abilityName = extractAbilityName(entry.message)
        if (abilityName) {
          analysis.detectedAbility = abilityName
        }
      }
      
      if (analysis.confidence === 0) {
        const confidence = extractConfidence(entry.message)
        if (confidence !== null) {
          analysis.confidence = confidence
        }
      }
    }
    
    // Detect context injection
    if (entry.message.includes('Ability context injected') || 
        entry.message.includes('💉 Injecting ability context') ||
        entry.message.includes('Context injected')) {
      analysis.contextInjected = true
    }
    
    // Extract tools mentioned
    if (entry.message.includes('Available Tools:') || 
        (entry.data && typeof entry.data === 'object' && 'tools' in entry.data)) {
      const data = entry.data as Record<string, unknown>
      const tools = data?.tools
      if (Array.isArray(tools)) {
        analysis.toolsMentioned.push(...tools.map(String))
      }
    }
    
    // Extract constraints
    if (entry.message.includes('Constraints:') || 
        (entry.data && typeof entry.data === 'object' && 'constraints' in entry.data)) {
      const data = entry.data as Record<string, unknown>
      const constraints = data?.constraints
      if (Array.isArray(constraints)) {
        analysis.constraintsMentioned.push(...constraints.map(String))
      }
    }
    
    // Extract hints
    if (entry.message.includes('Context Hints:') || 
        (entry.data && typeof entry.data === 'object' && 'hints' in entry.data)) {
      const data = entry.data as Record<string, unknown>
      const hints = data?.hints
      if (Array.isArray(hints)) {
        analysis.hintsMentioned.push(...hints.map(String))
      }
    }
    
    // Collect errors
    if (entry.level.toUpperCase() === 'ERROR') {
      analysis.errors.push(entry.message)
    }
    
    // Collect events
    if (entry.message.includes('EVENT:') || entry.message.includes('📡 EVENT')) {
      const event: LogEvent = {
        type: entry.message,
        timestamp: entry.timestamp,
        data: entry.data
      }
      analysis.events.push(event)
    }
  }
  
  return analysis
}

/**
 * Find specific log entry by pattern
 * 
 * @param entries - Log entries to search
 * @param pattern - String or regex pattern to match
 * @returns First matching entry or null
 */
export function findLogEntry(
  entries: LogEntry[], 
  pattern: string | RegExp
): LogEntry | null {
  const regex = typeof pattern === 'string' 
    ? new RegExp(pattern, 'i') 
    : pattern
  
  return entries.find(entry => regex.test(entry.message)) || null
}

/**
 * Filter log entries by level
 * 
 * @param entries - Log entries to filter
 * @param level - Log level to filter by
 * @returns Filtered entries
 */
export function filterByLevel(
  entries: LogEntry[], 
  level: string
): LogEntry[] {
  const normalizedLevel = level.toUpperCase()
  return entries.filter(entry => entry.level.toUpperCase() === normalizedLevel)
}

/**
 * Get error entries
 * 
 * @param entries - Log entries
 * @returns Error entries
 */
export function getErrors(entries: LogEntry[]): LogEntry[] {
  return filterByLevel(entries, 'ERROR')
}

/**
 * Check if ability was detected
 * 
 * @param analysis - Log analysis
 * @returns True if ability was detected
 */
export function wasAbilityDetected(analysis: LogAnalysis): boolean {
  return analysis.detectedAbility !== null
}

/**
 * Check if context was injected
 * 
 * @param analysis - Log analysis
 * @returns True if context was injected
 */
export function wasContextInjected(analysis: LogAnalysis): boolean {
  return analysis.contextInjected
}

/**
 * Check if specific tool was mentioned
 * 
 * @param analysis - Log analysis
 * @param toolName - Tool name to check
 * @returns True if tool was mentioned
 */
export function wasToolMentioned(analysis: LogAnalysis, toolName: string): boolean {
  return analysis.toolsMentioned.includes(toolName)
}
