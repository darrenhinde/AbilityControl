#!/usr/bin/env node

/**
 * Ability Control CLI
 * Main entry point for the CLI tool
 */

import { Command } from 'commander'
import { init } from './commands/init.js'
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Read package.json for version
const packageJson = JSON.parse(
  readFileSync(join(__dirname, '..', 'package.json'), 'utf-8')
)

const program = new Command()

program
  .name('ability-control')
  .description('CLI for managing Ability Control - Intent-driven orchestration for AI agents')
  .version(packageJson.version)

// Init command
program
  .command('init')
  .description('Initialize ability-control configuration')
  .option('-f, --force', 'Force reconfiguration if already exists')
  .option('-g, --global', 'Set up global abilities (~/.config/opencode/ability-control/)')
  .option('-l, --local', 'Set up local abilities (.opencode/ability-control/)')
  .action(async (options) => {
    try {
      await init(options)
    } catch (error) {
      console.error('Error:', error)
      process.exit(1)
    }
  })

// Future commands (placeholders)
program
  .command('add <name>')
  .description('Add a new custom ability (coming soon)')
  .action((name) => {
    console.log(`⏳ Coming soon: Add ability "${name}"`)
    console.log('For now, manually create a YAML file in abilities/')
  })

program
  .command('list')
  .description('List all abilities (coming soon)')
  .action(() => {
    console.log('⏳ Coming soon: List abilities')
  })

program
  .command('enable <name>')
  .description('Enable a built-in ability (coming soon)')
  .action((name) => {
    console.log(`⏳ Coming soon: Enable "${name}"`)
  })

program
  .command('disable <name>')
  .description('Disable a built-in ability (coming soon)')
  .action((name) => {
    console.log(`⏳ Coming soon: Disable "${name}"`)
  })

program
  .command('validate')
  .description('Validate ability files (coming soon)')
  .action(() => {
    console.log('⏳ Coming soon: Validate abilities')
  })

program
  .command('config')
  .description('Show current configuration (coming soon)')
  .action(() => {
    console.log('⏳ Coming soon: Show config')
  })

// Parse arguments
program.parse()
