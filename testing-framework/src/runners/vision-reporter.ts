/**
 * Vision Progress Reporter
 * 
 * Generates reports showing progress toward the complete vision
 */

import type { TestRunResult } from '../types/test-types.js'
import type { VisionProgress, VisionReport, FeatureStatus } from '../types/vision-types.js'
import { colorize } from '../../utils/helpers.js'
import { writeFile } from 'fs/promises'
import { join } from 'path'

export class VisionReporter {
  /**
   * Generate vision progress from test results
   */
  generateProgress(results: TestRunResult): VisionProgress {
    const intentDetection = this.getFeatureStatus(results, 'intent-detection')
    const contextInjection = this.getFeatureStatus(results, 'context-injection')
    const validatedInputs = this.getFeatureStatus(results, 'validated-inputs')
    const conditionalContext = this.getFeatureStatus(results, 'conditional-context')
    const multiTurnGuidance = this.getFeatureStatus(results, 'multi-turn-guidance')
    const handlerExecution = this.getFeatureStatus(results, 'handler-execution')
    const safety = this.getFeatureStatus(results, 'safety')
    const outputSchemas = this.getFeatureStatus(results, 'output-schema')
    
    // Count completed pillars
    const pillars = [intentDetection, contextInjection, validatedInputs]
    const pillarsComplete = pillars.filter(p => p.implemented && p.passing).length
    
    // Count completed features
    const allFeatures = [
      intentDetection,
      contextInjection,
      validatedInputs,
      conditionalContext,
      multiTurnGuidance,
      handlerExecution,
      safety,
      outputSchemas
    ]
    const featuresComplete = allFeatures.filter(f => f.implemented && f.passing).length
    
    return {
      pillars: {
        intentDetection,
        contextInjection,
        validatedInputs
      },
      originalFeatures: {
        conditionalContext,
        multiTurnGuidance,
        agentScoping: { implemented: false, tested: false, passing: false },
        outputSchemas
      },
      currentEnhancements: {
        safetyStack: safety,
        workflowOrchestration: { implemented: false, tested: false, passing: false },
        progressTracking: { implemented: false, tested: false, passing: false },
        registrySupport: { implemented: false, tested: false, passing: false }
      },
      overall: {
        pillarsComplete,
        pillarsTotal: 3,
        featuresComplete,
        featuresTotal: allFeatures.length,
        completionPercentage: (featuresComplete / allFeatures.length) * 100
      }
    }
  }
  
  /**
   * Get feature status from test results
   */
  private getFeatureStatus(results: TestRunResult, category: string): FeatureStatus {
    const categoryResult = results.byCategory.get(category)
    
    if (!categoryResult) {
      return {
        implemented: false,
        tested: false,
        passing: false,
        testCount: 0,
        passRate: 0
      }
    }
    
    const passRate = categoryResult.total > 0
      ? (categoryResult.passed / categoryResult.total) * 100
      : 0
    
    return {
      implemented: true,
      tested: categoryResult.total > 0,
      passing: categoryResult.failed === 0,
      testCount: categoryResult.total,
      passRate
    }
  }
  
  /**
   * Generate full vision report
   */
  generateReport(results: TestRunResult): VisionReport {
    const progress = this.generateProgress(results)
    const recommendations = this.generateRecommendations(progress)
    
    return {
      progress,
      timestamp: results.timestamp,
      testResults: {
        total: results.total.total,
        passed: results.total.passed,
        failed: results.total.failed
      },
      recommendations
    }
  }
  
  /**
   * Generate recommendations based on progress
   */
  private generateRecommendations(progress: VisionProgress): string[] {
    const recommendations: string[] = []
    
    // Check pillars
    if (!progress.pillars.validatedInputs.implemented) {
      recommendations.push('Implement validated inputs (Vision Pillar 3)')
    }
    
    // Check original features
    if (!progress.originalFeatures.conditionalContext.implemented) {
      recommendations.push('Implement conditional context loading for token optimization')
    }
    
    if (!progress.originalFeatures.multiTurnGuidance.implemented) {
      recommendations.push('Implement multi-turn guidance (on_success/on_failure)')
    }
    
    if (!progress.originalFeatures.outputSchemas.implemented) {
      recommendations.push('Implement output schemas for type-safe returns')
    }
    
    // Check enhancements
    if (!progress.currentEnhancements.safetyStack.implemented) {
      recommendations.push('Implement 8-layer safety stack')
    }
    
    if (!progress.currentEnhancements.workflowOrchestration.implemented) {
      recommendations.push('Implement workflow orchestration for multi-step execution')
    }
    
    return recommendations
  }
  
  /**
   * Print vision report to console
   */
  printReport(report: VisionReport): void {
    console.log('\n' + '='.repeat(60))
    console.log(colorize('🎯 VISION-ALIGNED PROGRESS REPORT', 'bright'))
    console.log('='.repeat(60))
    
    const { progress } = report
    
    // Pillars
    console.log(colorize('\n📊 Vision Pillars:', 'cyan'))
    this.printFeature('1. Intent Detection', progress.pillars.intentDetection)
    this.printFeature('2. Context Injection', progress.pillars.contextInjection)
    this.printFeature('3. Validated Inputs', progress.pillars.validatedInputs)
    
    // Original Features
    console.log(colorize('\n🎨 Original Vision Features:', 'cyan'))
    this.printFeature('4. Conditional Context Loading', progress.originalFeatures.conditionalContext)
    this.printFeature('5. Multi-Turn Guidance', progress.originalFeatures.multiTurnGuidance)
    this.printFeature('6. Agent Scoping', progress.originalFeatures.agentScoping)
    this.printFeature('7. Output Schemas', progress.originalFeatures.outputSchemas)
    
    // Current Enhancements
    console.log(colorize('\n⚡ Current Design Enhancements:', 'cyan'))
    this.printFeature('8. Safety Stack', progress.currentEnhancements.safetyStack)
    this.printFeature('9. Workflow Orchestration', progress.currentEnhancements.workflowOrchestration)
    this.printFeature('10. Progress Tracking', progress.currentEnhancements.progressTracking)
    this.printFeature('11. Registry Support', progress.currentEnhancements.registrySupport)
    
    // Overall Progress
    console.log(colorize('\n📈 Overall Progress:', 'cyan'))
    console.log(`   Pillars: ${progress.overall.pillarsComplete}/${progress.overall.pillarsTotal} complete`)
    console.log(`   Features: ${progress.overall.featuresComplete}/${progress.overall.featuresTotal} complete`)
    console.log(`   Completion: ${colorize(progress.overall.completionPercentage.toFixed(1) + '%', 'bright')}`)
    
    // Test Results
    console.log(colorize('\n🧪 Test Results:', 'cyan'))
    console.log(`   Total: ${report.testResults.total}`)
    console.log(`   Passed: ${colorize(String(report.testResults.passed), 'green')}`)
    console.log(`   Failed: ${colorize(String(report.testResults.failed), report.testResults.failed > 0 ? 'red' : 'green')}`)
    
    // Recommendations
    if (report.recommendations.length > 0) {
      console.log(colorize('\n💡 Next Steps:', 'yellow'))
      for (const rec of report.recommendations) {
        console.log(`   • ${rec}`)
      }
    }
    
    console.log('\n' + '='.repeat(60) + '\n')
  }
  
  /**
   * Print feature status
   */
  private printFeature(name: string, status: FeatureStatus): void {
    let icon = '⏳'
    let statusText = 'Not implemented'
    let color: 'green' | 'yellow' | 'red' | 'dim' = 'dim'
    
    if (status.implemented && status.passing) {
      icon = '✅'
      statusText = `${status.testCount} tests passing (${status.passRate?.toFixed(0)}%)`
      color = 'green'
    } else if (status.implemented && !status.passing) {
      icon = '❌'
      statusText = `${status.testCount} tests, some failing`
      color = 'red'
    } else if (status.implemented) {
      icon = '⚠️'
      statusText = 'Implemented, not tested'
      color = 'yellow'
    }
    
    console.log(`   ${icon} ${name}: ${colorize(statusText, color)}`)
  }
  
  /**
   * Save report to file
   */
  async saveReport(report: VisionReport, outputPath: string): Promise<void> {
    const json = JSON.stringify(report, null, 2)
    await writeFile(outputPath, json, 'utf-8')
  }
}
