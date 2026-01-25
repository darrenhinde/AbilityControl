/**
 * Common Types
 * 
 * Shared type definitions used across the testing framework.
 */

/**
 * Validation result with optional value and error
 */
export interface ValidationResult<T = string> {
  valid: boolean
  value?: T
  error?: string
}

/**
 * Generic result type for operations that can succeed or fail
 */
export interface Result<T, E = Error> {
  success: boolean
  data?: T
  error?: E
}

/**
 * Async result type
 */
export type AsyncResult<T, E = Error> = Promise<Result<T, E>>

/**
 * Optional value type
 */
export type Optional<T> = T | null | undefined

/**
 * Predicate function type
 */
export type Predicate<T> = (value: T) => boolean

/**
 * Async predicate function type
 */
export type AsyncPredicate<T> = (value: T) => Promise<boolean>

/**
 * Mapper function type
 */
export type Mapper<T, U> = (value: T) => U

/**
 * Async mapper function type
 */
export type AsyncMapper<T, U> = (value: T) => Promise<U>
