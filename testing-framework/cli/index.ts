#!/usr/bin/env node

/**
 * Vision-Aligned Testing Framework
 * Main Entry Point (CLI)
 * 
 * REFACTORED FROM: src/index.ts
 * IMPROVEMENTS:
 * - Uses new module structure
 * - Thin CLI layer (orchestration only)
 * - All business logic in modules
 */

import { Command } from 'commander'
import { colorize } from '../core/utils/formatters.js'
import { 
  intentDetectionSuite, 
  contextInjectionSuite, 
  cookieHelperSuite 
} from '../modules/testing/suites/index.js'

// NOTE: TestRunner will be migrated in a future step
// For now, we'll import from the old location
import { TestRunner } from '../src/runners/test-runner.js'
import { VisionReporter } from '../src/runners/vision-reporter.js'
import { join } from 'path'

const program = new Command()

program
  .name('ability-control-test')
  .description('Vision-aligned testing framework for Ability Control plugin')
  .version('0.2.0')

program
  .option('-c, --category <category>', 'Run specific test category')
  .option('-t, --test <name>', 'Run specific test by name')
  .option('-v, --verbose', 'Verbose output')
  .option('--no-cleanup', 'Keep test sessions (don\'t cleanup)')
  .option('--debug', 'Debug mode')
  .option('--vision', 'Generate vision progress report')
  .option('--project-dir <path>', 'Project directory', process.cwd())
  .option('--report-file <path>', 'Save report to file')

program.parse()

const options = program.opts()

async function main() {
  try {
    console.log(colorize('\n🎯 Ability Control Testing Framework\n', 'bright'))
    
    // Get project directory (go up from testing-framework to ability-control root)
    const projectDir = options.projectDir || join(process.cwd(), '..')
    
    // Initialize test runner
    const runner = new TestRunner({
      projectDir,
      category: options.category,
      testName: options.test,
      verbose: options.verbose,
      cleanup: options.cleanup,
      debug: options.debug
    })
    
    await runner.initialize()
    
    // Define test suites (using new module structure)
    const suites = [
      intentDetectionSuite,
      contextInjectionSuite,
      cookieHelperSuite
    ]
    
    // Run tests
    const results = await runner.runAllSuites(suites)
    
    // Print summary
    runner.printSummary(results)
    
    // Generate vision report if requested
    if (options.vision) {
      const reporter = new VisionReporter()
      const report = reporter.generateReport(results)
      reporter.printReport(report)
      
      // Save to file if specified
      if (options.reportFile) {
        await reporter.saveReport(report, options.reportFile)
        console.log(colorize(`\n📄 Report saved to: ${options.reportFile}\n`, 'green'))
      }
    }
    
    // Cleanup
    await runner.cleanup()
    
    // Exit with appropriate code
    process.exit(results.total.failed > 0 ? 1 : 0)
    
  } catch (error) {
    console.error(colorize('\n❌ Fatal error:', 'red'), error)
    process.exit(1)
  }
}

main()
