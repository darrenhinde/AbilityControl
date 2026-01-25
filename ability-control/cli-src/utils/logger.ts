/**
 * CLI Logger Utilities
 * Provides colored console output for the CLI
 */

export const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  
  // Colors
  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',
  
  // Background
  bgBlack: '\x1b[40m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
  bgMagenta: '\x1b[45m',
  bgCyan: '\x1b[46m',
  bgWhite: '\x1b[47m',
}

export function log(message: string, color: keyof typeof colors = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

export function success(message: string) {
  log(`✓ ${message}`, 'green')
}

export function error(message: string) {
  log(`✗ ${message}`, 'red')
}

export function warn(message: string) {
  log(`⚠ ${message}`, 'yellow')
}

export function info(message: string) {
  log(`ℹ ${message}`, 'blue')
}

export function box(title: string, lines: string[], width = 60) {
  const border = '─'.repeat(width - 2)
  
  log(`┌${border}┐`, 'cyan')
  log(`│ ${title.padEnd(width - 3)}│`, 'cyan')
  log(`├${border}┤`, 'cyan')
  
  lines.forEach(line => {
    log(`│ ${line.padEnd(width - 3)}│`, 'reset')
  })
  
  log(`└${border}┘`, 'cyan')
}

export function header(text: string) {
  console.log('')
  log(text, 'bright')
  console.log('')
}

export function section(text: string) {
  console.log('')
  log(text, 'cyan')
}

export function code(text: string) {
  log(`  ${text}`, 'gray')
}
