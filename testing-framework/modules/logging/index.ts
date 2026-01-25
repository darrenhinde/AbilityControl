/**
 * Logging Module
 * 
 * Public API for log reading, parsing, and analysis.
 * 
 * REFACTORED FROM: utils/log-parser.ts
 * IMPROVEMENTS:
 * - Separated concerns (reader, parser, analyzer)
 * - Fixed path traversal vulnerability
 * - Uses pure functions from core
 * - Better type safety
 */

import { parseLogFile } from '../../core/utils/parsers.js'
import { readSessionLog, logFileExists } from './reader.js'
import { analyzeLogEntries } from './analyzer.js'
import type { LogAnalysis } from '../../core/types/log.types.js'

/**
 * Read and analyze a session log file
 * 
 * Convenience function that combines reading, parsing, and analyzing.
 * 
 * @param projectDir - Project directory
 * @param sessionId - Session ID
 * @returns Log analysis
 */
export async function analyzeSessionLog(
  projectDir: string, 
  sessionId: string
): Promise<LogAnalysis> {
  // Read log file (with security validation)
  const content = await readSessionLog(projectDir, sessionId)
  
  // Parse log content
  const entries = parseLogFile(content)
  
  // Analyze entries
  return analyzeLogEntries(entries)
}

// Re-export all functions
export { readSessionLog, logFileExists } from './reader.js'
export { 
  analyzeLogEntries, 
  findLogEntry, 
  filterByLevel, 
  getErrors,
  wasAbilityDetected,
  wasContextInjected,
  wasToolMentioned
} from './analyzer.js'
