/**
 * Log Parser Utility
 * 
 * Parses .tmp/ability-control/{sessionID}.log files to extract test data
 */

import { readFile } from 'fs/promises'
import { join } from 'path'

export interface LogEntry {
  timestamp: string
  level: string
  message: string
  data?: any
}

export interface LogAnalysis {
  detectedAbility: string | null
  confidence: number
  contextInjected: boolean
  toolsMentioned: string[]
  constraintsMentioned: string[]
  hintsMentioned: string[]
  errors: string[]
  events: Array<{ type: string, timestamp: string, data?: any }>
  rawEntries: LogEntry[]
}

export class LogParser {
  /**
   * Parse a log file and return structured entries
   */
  parseLogFile(content: string): LogEntry[] {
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
        let data = null
        let jsonLines: string[] = []
        let j = i + 1
        
        // Collect potential JSON lines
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
        
        entries.push({ timestamp, level, message, data })
      }
    }
    
    return entries
  }
  
  /**
   * Parse a single log line
   * Format: [2026-01-25T02:51:26.107Z] [INFO] 🎯 ABILITY DETECTED: explore-codebase
   */
  private parseLogLine(line: string): LogEntry | null {
    try {
      // Match: [timestamp] [level] message
      const match = line.match(/^\[(.*?)\] \[(.*?)\] (.+)$/)
      if (!match) return null
      
      const [, timestamp, level, messageWithData] = match
      
      // Try to extract JSON data if present
      let message = messageWithData
      let data = null
      
      // Check if there's JSON data on the next lines
      const jsonMatch = messageWithData.match(/^(.*?)\n({.+})$/s)
      if (jsonMatch) {
        message = jsonMatch[1]
        try {
          data = JSON.parse(jsonMatch[2])
        } catch {
          // Not valid JSON, keep as is
        }
      }
      
      return { timestamp, level, message, data }
    } catch {
      return null
    }
  }
  
  /**
   * Analyze log entries to extract test-relevant information
   */
  analyzeLogEntries(entries: LogEntry[]): LogAnalysis {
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
      if (entry.message.includes('🎯 ABILITY DETECTED') || entry.message.includes('ABILITY DETECTED')) {
        if (entry.data?.ability) {
          analysis.detectedAbility = entry.data.ability
        }
        if (entry.data?.confidence) {
          const confStr = entry.data.confidence
          analysis.confidence = typeof confStr === 'string' 
            ? parseFloat(confStr.replace('%', '')) / 100
            : confStr
        }
      }
      
      // Detect context injection
      if (entry.message.includes('Ability context injected') || 
          entry.message.includes('💉 Injecting ability context')) {
        analysis.contextInjected = true
      }
      
      // Extract tools mentioned
      if (entry.message.includes('Available Tools:') || entry.data?.tools) {
        const tools = entry.data?.tools || []
        analysis.toolsMentioned.push(...tools)
      }
      
      // Extract constraints
      if (entry.message.includes('Constraints:') || entry.data?.constraints) {
        const constraints = entry.data?.constraints || []
        analysis.constraintsMentioned.push(...constraints)
      }
      
      // Extract hints
      if (entry.message.includes('Context Hints:') || entry.data?.hints) {
        const hints = entry.data?.hints || []
        analysis.hintsMentioned.push(...hints)
      }
      
      // Collect errors
      if (entry.level === 'ERROR') {
        analysis.errors.push(entry.message)
      }
      
      // Collect events
      if (entry.message.includes('EVENT:') || entry.message.includes('📡 EVENT')) {
        analysis.events.push({
          type: entry.message,
          timestamp: entry.timestamp,
          data: entry.data
        })
      }
    }
    
    return analysis
  }
  
  /**
   * Read and analyze a log file by session ID
   */
  async analyzeSessionLog(projectDir: string, sessionID: string): Promise<LogAnalysis> {
    const logPath = join(projectDir, '.tmp', 'ability-control', `${sessionID}.log`)
    
    try {
      const content = await readFile(logPath, 'utf-8')
      const entries = this.parseLogFile(content)
      return this.analyzeLogEntries(entries)
    } catch (error) {
      throw new Error(`Failed to read log file: ${logPath}. Error: ${error}`)
    }
  }
  
  /**
   * Find specific log entry by pattern
   */
  findLogEntry(entries: LogEntry[], pattern: string | RegExp): LogEntry | null {
    return entries.find(entry => {
      if (typeof pattern === 'string') {
        return entry.message.includes(pattern)
      }
      return pattern.test(entry.message)
    }) || null
  }
  
  /**
   * Find all log entries matching pattern
   */
  findAllLogEntries(entries: LogEntry[], pattern: string | RegExp): LogEntry[] {
    return entries.filter(entry => {
      if (typeof pattern === 'string') {
        return entry.message.includes(pattern)
      }
      return pattern.test(entry.message)
    })
  }
  
  /**
   * Check if log contains specific text
   */
  logContains(entries: LogEntry[], text: string): boolean {
    return entries.some(entry => entry.message.includes(text))
  }
  
  /**
   * Check if log does NOT contain specific text
   */
  logNotContains(entries: LogEntry[], text: string): boolean {
    return !this.logContains(entries, text)
  }
}
