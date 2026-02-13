/**
 * Vision Progress Tracking Types
 */

export interface FeatureStatus {
  implemented: boolean
  tested: boolean
  passing: boolean
  testCount?: number
  passRate?: number
}

export interface VisionProgress {
  // Original Vision - 3 Pillars
  pillars: {
    intentDetection: FeatureStatus
    contextInjection: FeatureStatus
    validatedInputs: FeatureStatus
  }
  
  // Original Vision - Additional Features
  originalFeatures: {
    conditionalContext: FeatureStatus
    multiTurnGuidance: FeatureStatus
    agentScoping: FeatureStatus
    outputSchemas: FeatureStatus
  }
  
  // Current Design - Enhancements
  currentEnhancements: {
    safetyStack: FeatureStatus
    workflowOrchestration: FeatureStatus
    progressTracking: FeatureStatus
    registrySupport: FeatureStatus
  }
  
  // Overall metrics
  overall: {
    pillarsComplete: number
    pillarsTotal: number
    featuresComplete: number
    featuresTotal: number
    completionPercentage: number
  }
}

export interface VisionReport {
  progress: VisionProgress
  timestamp: string
  testResults: {
    total: number
    passed: number
    failed: number
  }
  recommendations: string[]
}
