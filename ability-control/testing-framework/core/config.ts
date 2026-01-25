/**
 * Testing Framework Configuration
 * 
 * All configuration constants in one place.
 * No magic numbers scattered throughout the codebase.
 */

export const TEST_CONFIG = {
  /**
   * SDK Configuration
   */
  sdk: {
    /** Default port for OpenCode SDK server */
    defaultPort: 4096,
    
    /** Default hostname for SDK server */
    defaultHostname: "127.0.0.1",
    
    /** Default server URL for client connections */
    defaultServerUrl: "http://localhost:4096",
    
    /** Default model configuration */
    defaultModel: {
      providerID: "anthropic",
      modelID: "claude-3-5-sonnet-20241022"
    },
    
    /** Health check timeout (ms) */
    healthCheckTimeout: 5000
  },
  
  /**
   * Timing Configuration
   */
  timing: {
    /** Delay between test executions (ms) */
    testDelay: 1000,
    
    /** Default timeout for async operations (ms) */
    defaultTimeout: 5000,
    
    /** Polling interval for waitFor conditions (ms) */
    pollingInterval: 100,
    
    /** Initial retry delay (ms) */
    retryInitialDelay: 100,
    
    /** Maximum retry delay (ms) */
    retryMaxDelay: 5000,
    
    /** Retry backoff factor */
    retryBackoffFactor: 2,
    
    /** Maximum retry attempts */
    maxRetryAttempts: 3
  },
  
  /**
   * Path Configuration
   */
  paths: {
    /** Log directory relative to project root */
    logDirectory: '.tmp/ability-control',
    
    /** Default abilities directory */
    defaultAbilitiesDir: 'abilities'
  },
  
  /**
   * Security Configuration
   */
  security: {
    /** Maximum allowed path length */
    maxPathLength: 255,
    
    /** Dangerous system paths to block */
    dangerousPaths: ['/etc', '/sys', '/usr', '/bin', '/sbin', '/var', '/root']
  },
  
  /**
   * Display Configuration
   */
  display: {
    /** Default truncation length for strings */
    defaultTruncateLength: 100,
    
    /** Milliseconds threshold for displaying as seconds */
    secondsThreshold: 1000,
    
    /** Milliseconds in a minute */
    minuteThreshold: 60000
  },
  
  /**
   * Test Configuration
   */
  test: {
    /** Prefix for test session titles */
    sessionTitlePrefix: '[TEST]',
    
    /** Default noReply setting for test prompts */
    defaultNoReply: true
  }
} as const

/**
 * Terminal color codes
 */
export const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m'
} as const
