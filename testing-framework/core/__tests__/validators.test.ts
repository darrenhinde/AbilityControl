/**
 * Validators Tests
 * 
 * Test suite for security-critical validation functions.
 */

import { describe, it, expect } from 'vitest'
import { validateSessionId, validatePath, validateConfidence } from '../utils/validators.js'

describe('validateSessionId', () => {
  it('should accept valid session IDs', () => {
    const result = validateSessionId('abc-123-def')
    expect(result.valid).toBe(true)
    expect(result.value).toBe('abc-123-def')
  })
  
  it('should reject empty session IDs', () => {
    const result = validateSessionId('')
    expect(result.valid).toBe(false)
    expect(result.error).toContain('empty')
  })
  
  it('should reject path traversal attempts with ..', () => {
    const result = validateSessionId('../../../etc/passwd')
    expect(result.valid).toBe(false)
    expect(result.error).toContain('Path traversal')
  })
  
  it('should reject session IDs with path separators', () => {
    const result1 = validateSessionId('abc/def')
    expect(result1.valid).toBe(false)
    expect(result1.error).toContain('path separators')
    
    const result2 = validateSessionId('abc\\def')
    expect(result2.valid).toBe(false)
    expect(result2.error).toContain('path separators')
  })
  
  it('should reject session IDs with null bytes', () => {
    const result = validateSessionId('abc\0def')
    expect(result.valid).toBe(false)
    expect(result.error).toContain('null bytes')
  })
  
  it('should reject session IDs that are too long', () => {
    const longId = 'a'.repeat(300)
    const result = validateSessionId(longId)
    expect(result.valid).toBe(false)
    expect(result.error).toContain('too long')
  })
})

describe('validatePath', () => {
  it('should accept paths within base directory', () => {
    const result = validatePath('/home/user/project/file.txt', '/home/user/project')
    expect(result.valid).toBe(true)
  })
  
  it('should reject paths outside base directory', () => {
    const result = validatePath('/home/other/file.txt', '/home/user/project')
    expect(result.valid).toBe(false)
    expect(result.error).toContain('outside allowed directory')
  })
  
  it('should reject path traversal attempts', () => {
    const result = validatePath('/home/user/project/../../../etc/passwd', '/home/user/project')
    expect(result.valid).toBe(false)
  })
  
  it('should reject system paths', () => {
    const systemPaths = ['/etc/passwd', '/sys/kernel', '/usr/bin', '/root/.ssh']
    
    systemPaths.forEach(path => {
      const result = validatePath(path, '/home/user/project')
      expect(result.valid).toBe(false)
      expect(result.error).toContain('system directory')
    })
  })
})

describe('validateConfidence', () => {
  it('should accept valid confidence values', () => {
    const result1 = validateConfidence(0.5)
    expect(result1.valid).toBe(true)
    expect(result1.value).toBe(0.5)
    
    const result2 = validateConfidence(0)
    expect(result2.valid).toBe(true)
    
    const result3 = validateConfidence(1)
    expect(result3.valid).toBe(true)
  })
  
  it('should reject confidence values outside 0-1 range', () => {
    const result1 = validateConfidence(-0.1)
    expect(result1.valid).toBe(false)
    
    const result2 = validateConfidence(1.1)
    expect(result2.valid).toBe(false)
  })
  
  it('should reject non-finite values', () => {
    const result1 = validateConfidence(Infinity)
    expect(result1.valid).toBe(false)
    
    const result2 = validateConfidence(NaN)
    expect(result2.valid).toBe(false)
  })
})
