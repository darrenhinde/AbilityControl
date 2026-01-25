/**
 * Validators
 * 
 * Pure validation functions for security and data integrity.
 * 
 * SECURITY: These validators prevent path traversal attacks and other
 * security vulnerabilities.
 */

import { normalize, resolve } from 'path'
import type { ValidationResult } from '../types/common.types.js'
import { TEST_CONFIG } from '../config.js'

/**
 * Validate session ID to prevent path traversal attacks
 * 
 * SECURITY FIX: Prevents path traversal via session IDs like "../../etc/passwd"
 * 
 * @param id - Session ID to validate
 * @returns Validation result with sanitized value or error
 * 
 * @example
 * ```typescript
 * const result = validateSessionId("abc-123")
 * if (!result.valid) {
 *   throw new Error(result.error)
 * }
 * const safePath = join(logDir, `${result.value}.log`)
 * ```
 */
export function validateSessionId(id: string): ValidationResult {
  // Check for empty or whitespace-only ID
  if (!id || id.trim() === '') {
    return { 
      valid: false, 
      error: 'Session ID cannot be empty' 
    }
  }
  
  // Check for path traversal sequences
  if (id.includes('..')) {
    return { 
      valid: false, 
      error: 'Path traversal detected in session ID' 
    }
  }
  
  // Check for path separators (Unix and Windows)
  if (id.includes('/') || id.includes('\\')) {
    return { 
      valid: false, 
      error: 'Session ID cannot contain path separators' 
    }
  }
  
  // Check for null bytes (can bypass some security checks)
  if (id.includes('\0')) {
    return { 
      valid: false, 
      error: 'Session ID cannot contain null bytes' 
    }
  }
  
  // Check maximum length
  if (id.length > TEST_CONFIG.security.maxPathLength) {
    return { 
      valid: false, 
      error: `Session ID too long (max ${TEST_CONFIG.security.maxPathLength} characters)` 
    }
  }
  
  // Valid session ID
  return { 
    valid: true, 
    value: id.trim() 
  }
}

/**
 * Validate file path to prevent path traversal attacks
 * 
 * SECURITY: Ensures path is within allowed base directory and not a system path
 * 
 * @param targetPath - Path to validate
 * @param basePath - Base directory that path must be within
 * @returns Validation result with normalized path or error
 * 
 * @example
 * ```typescript
 * const result = validatePath(userPath, projectDir)
 * if (!result.valid) {
 *   throw new Error(result.error)
 * }
 * const safePath = result.value // Normalized, validated path
 * ```
 */
export function validatePath(targetPath: string, basePath: string): ValidationResult {
  // Normalize and resolve paths to eliminate .. sequences
  const normalizedTarget = normalize(resolve(targetPath))
  const normalizedBase = normalize(resolve(basePath))
  
  // Check if path is within base directory
  if (!normalizedTarget.startsWith(normalizedBase)) {
    return { 
      valid: false, 
      error: 'Path outside allowed directory' 
    }
  }
  
  // Block access to dangerous system paths
  const dangerousPaths = TEST_CONFIG.security.dangerousPaths
  for (const dangerousPath of dangerousPaths) {
    if (normalizedTarget.startsWith(dangerousPath)) {
      return { 
        valid: false, 
        error: `Access to system directory not allowed: ${dangerousPath}` 
      }
    }
  }
  
  // Valid path
  return { 
    valid: true, 
    value: normalizedTarget 
  }
}

/**
 * Validate timeout value
 * 
 * @param timeout - Timeout in milliseconds
 * @returns Validation result
 */
export function validateTimeout(timeout: number): ValidationResult<number> {
  if (timeout <= 0) {
    return { 
      valid: false, 
      error: 'Timeout must be positive' 
    }
  }
  
  if (!Number.isFinite(timeout)) {
    return { 
      valid: false, 
      error: 'Timeout must be a finite number' 
    }
  }
  
  return { 
    valid: true, 
    value: timeout 
  }
}

/**
 * Validate confidence score (0-1)
 * 
 * @param confidence - Confidence score
 * @returns Validation result
 */
export function validateConfidence(confidence: number): ValidationResult<number> {
  if (confidence < 0 || confidence > 1) {
    return { 
      valid: false, 
      error: 'Confidence must be between 0 and 1' 
    }
  }
  
  if (!Number.isFinite(confidence)) {
    return { 
      valid: false, 
      error: 'Confidence must be a finite number' 
    }
  }
  
  return { 
    valid: true, 
    value: confidence 
  }
}

/**
 * Validate port number
 * 
 * @param port - Port number
 * @returns Validation result
 */
export function validatePort(port: number): ValidationResult<number> {
  if (!Number.isInteger(port)) {
    return { 
      valid: false, 
      error: 'Port must be an integer' 
    }
  }
  
  if (port < 1 || port > 65535) {
    return { 
      valid: false, 
      error: 'Port must be between 1 and 65535' 
    }
  }
  
  return { 
    valid: true, 
    value: port 
  }
}
