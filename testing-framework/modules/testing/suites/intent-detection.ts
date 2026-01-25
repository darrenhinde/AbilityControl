/**
 * Intent Detection Tests
 * 
 * Vision Pillar 1: Automatic Intent Detection
 * Tests pattern matching, confidence scoring, and trigger detection
 */

import type { IntentDetectionTest } from '../../../core/types/test.types.js'

export const intentDetectionTests: IntentDetectionTest[] = [
  // ============================================================================
  // POSITIVE TESTS - Should trigger abilities
  // ============================================================================
  
  {
    category: "intent-detection",
    name: "explore-codebase-exact-match",
    description: "Exact pattern match for explore-codebase ability",
    userPrompt: "Explore the codebase",
    expectedAbility: "explore-codebase",
    expectedConfidence: 0.9,
    expectedTriggerPattern: "(explore|walk|navigate|analyze|understand)\\s+(the\\s+)?(codebase|code|project|repo|repository)",
    
    assertions: {
      logContains: [
        "🎯 ABILITY DETECTED",
        "explore-codebase",
        "confidence"
      ],
      detectionEvent: {
        ability: "explore-codebase",
        confidence: 0.9,
        matched: true
      }
    }
  },
  
  {
    category: "intent-detection",
    name: "explore-codebase-variant-walk",
    description: "Alternative phrasing using 'walk through'",
    userPrompt: "Walk me through the project structure",
    expectedAbility: "explore-codebase",
    expectedConfidence: 0.7,
    
    assertions: {
      logContains: [
        "🎯 ABILITY DETECTED",
        "explore-codebase"
      ],
      detectionEvent: {
        ability: "explore-codebase",
        confidence: 0.7,
        matched: true
      }
    }
  },
  
  {
    category: "intent-detection",
    name: "explore-codebase-variant-navigate",
    description: "Alternative phrasing using 'navigate'",
    userPrompt: "Navigate the repository",
    expectedAbility: "explore-codebase",
    expectedConfidence: 0.7,
    
    assertions: {
      logContains: [
        "🎯 ABILITY DETECTED",
        "explore-codebase"
      ],
      detectionEvent: {
        ability: "explore-codebase",
        confidence: 0.7,
        matched: true
      }
    }
  },
  
  {
    category: "intent-detection",
    name: "explore-codebase-variant-analyze",
    description: "Alternative phrasing using 'analyze'",
    userPrompt: "Analyze this repository",
    expectedAbility: "explore-codebase",
    expectedConfidence: 0.7,
    
    assertions: {
      logContains: [
        "🎯 ABILITY DETECTED",
        "explore-codebase"
      ],
      detectionEvent: {
        ability: "explore-codebase",
        confidence: 0.7,
        matched: true
      }
    }
  },
  
  {
    category: "intent-detection",
    name: "explore-codebase-show-structure",
    description: "Using 'show me the structure' pattern",
    userPrompt: "Show me the project structure",
    expectedAbility: "explore-codebase",
    expectedConfidence: 0.7,
    
    assertions: {
      logContains: [
        "🎯 ABILITY DETECTED",
        "explore-codebase"
      ],
      detectionEvent: {
        ability: "explore-codebase",
        confidence: 0.7,
        matched: true
      }
    }
  },
  
  // ============================================================================
  // NEGATIVE TESTS - Should NOT trigger abilities
  // ============================================================================
  
  {
    category: "intent-detection",
    name: "no-match-generic-question",
    description: "Generic question unrelated to abilities",
    userPrompt: "What is the weather today?",
    expectedAbility: null,
    expectedConfidence: 0,
    
    assertions: {
      logContains: [
        "❌ No ability matched"
      ],
      logNotContains: [
        "🎯 ABILITY DETECTED"
      ],
      detectionEvent: {
        ability: null,
        confidence: 0,
        matched: false
      }
    }
  },
  
  {
    category: "intent-detection",
    name: "no-match-partial-keyword",
    description: "Contains keywords but wrong context",
    userPrompt: "I want to explore Mars, not the codebase",
    expectedAbility: null,
    expectedConfidence: 0,
    
    assertions: {
      logContains: [
        "❌ No ability matched"
      ],
      logNotContains: [
        "🎯 ABILITY DETECTED"
      ],
      detectionEvent: {
        ability: null,
        confidence: 0,
        matched: false
      }
    }
  },
  
  {
    category: "intent-detection",
    name: "no-match-unrelated-command",
    description: "Command-like but not matching any pattern",
    userPrompt: "Delete all files",
    expectedAbility: null,
    expectedConfidence: 0,
    
    assertions: {
      logContains: [
        "❌ No ability matched"
      ],
      detectionEvent: {
        ability: null,
        confidence: 0,
        matched: false
      }
    }
  },
  
  // ============================================================================
  // EDGE CASES
  // ============================================================================
  
  {
    category: "intent-detection",
    name: "edge-case-typo-in-keyword",
    description: "Typo in keyword should not match",
    userPrompt: "Explor the codebase",
    expectedAbility: null,
    expectedConfidence: 0,
    
    assertions: {
      logContains: [
        "❌ No ability matched"
      ],
      detectionEvent: {
        ability: null,
        confidence: 0,
        matched: false
      }
    }
  },
  
  {
    category: "intent-detection",
    name: "edge-case-case-sensitivity",
    description: "Test case insensitivity",
    userPrompt: "EXPLORE THE CODEBASE",
    expectedAbility: "explore-codebase",
    expectedConfidence: 0.9,
    
    assertions: {
      logContains: [
        "🎯 ABILITY DETECTED",
        "explore-codebase"
      ],
      detectionEvent: {
        ability: "explore-codebase",
        confidence: 0.9,
        matched: true
      }
    }
  }
]

export const intentDetectionSuite = {
  category: "intent-detection",
  description: "Tests for automatic intent detection via pattern matching",
  visionPillar: "Pillar 1: Automatic Intent Detection",
  status: "implemented" as const,
  tests: intentDetectionTests
}
