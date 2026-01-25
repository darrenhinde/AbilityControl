/**
 * Log Reader
 * 
 * Handles file I/O for reading log files.
 * 
 * SECURITY: Uses validateSessionId to prevent path traversal attacks.
 */

import { readFile } from 'fs/promises'
import { join } from 'path'
import { validateSessionId } from '../../core/utils/validators.js'
import { TEST_CONFIG } from '../../core/config.js'

/**
 * Read session log file
 * 
 * SECURITY FIX: Validates session ID to prevent path traversal
 * 
 * @param projectDir - Project directory
 * @param sessionId - Session ID (validated for security)
 * @returns Log file content
 * 
 * @throws Error if session ID is invalid or file cannot be read
 */
export async function readSessionLog(
  projectDir: string, 
  sessionId: string
): Promise<string> {
  // SECURITY: Validate session ID to prevent path traversal
  const validation = validateSessionId(sessionId)
  if (!validation.valid) {
    throw new Error(`Invalid session ID: ${validation.error}`)
  }
  
  // Safe to use validated session ID in path
  const logPath = join(
    projectDir, 
    TEST_CONFIG.paths.logDirectory, 
    `${validation.value}.log`
  )
  
  try {
    return await readFile(logPath, 'utf-8')
  } catch (error) {
    throw new Error(`Failed to read log file: ${logPath}. Error: ${error}`)
  }
}

/**
 * Check if log file exists
 * 
 * @param projectDir - Project directory
 * @param sessionId - Session ID
 * @returns True if log file exists
 */
export async function logFileExists(
  projectDir: string, 
  sessionId: string
): Promise<boolean> {
  try {
    await readSessionLog(projectDir, sessionId)
    return true
  } catch {
    return false
  }
}
