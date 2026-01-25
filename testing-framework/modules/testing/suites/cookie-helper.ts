/**
 * Cookie Helper Tests
 * 
 * Tests for the cookie-helper ability
 * Validates detection of baking/cookie-related prompts
 */

import type { IntentDetectionTest, ContextInjectionTest } from '../../../core/types/test.types.js'

export const cookieHelperIntentTests: IntentDetectionTest[] = [
  // ============================================================================
  // POSITIVE TESTS - Should trigger cookie-helper
  // ============================================================================
  
  {
    category: "intent-detection",
    name: "cookie-helper-bake-cookies",
    description: "User wants to bake cookies",
    userPrompt: "I want to bake cookies",
    expectedAbility: "cookie-helper",
    expectedConfidence: 0.7,
    
    assertions: {
      logContains: [
        "🎯 ABILITY DETECTED",
        "cookie-helper"
      ],
      detectionEvent: {
        ability: "cookie-helper",
        confidence: 0.7,
        matched: true
      }
    }
  },
  
  {
    category: "intent-detection",
    name: "cookie-helper-dessert",
    description: "User asks about dessert",
    userPrompt: "How do I make dessert?",
    expectedAbility: "cookie-helper",
    expectedConfidence: 0.7,
    
    assertions: {
      logContains: [
        "🎯 ABILITY DETECTED",
        "cookie-helper"
      ],
      detectionEvent: {
        ability: "cookie-helper",
        confidence: 0.7,
        matched: true
      }
    }
  },
  
  {
    category: "intent-detection",
    name: "cookie-helper-baking",
    description: "User mentions baking",
    userPrompt: "Let's bake something sweet",
    expectedAbility: "cookie-helper",
    expectedConfidence: 0.7,
    
    assertions: {
      logContains: [
        "🎯 ABILITY DETECTED",
        "cookie-helper"
      ],
      detectionEvent: {
        ability: "cookie-helper",
        confidence: 0.7,
        matched: true
      }
    }
  },
  
  {
    category: "intent-detection",
    name: "cookie-helper-just-cookie",
    description: "User just says cookie",
    userPrompt: "cookie",
    expectedAbility: "cookie-helper",
    expectedConfidence: 0.9,
    
    assertions: {
      logContains: [
        "🎯 ABILITY DETECTED",
        "cookie-helper"
      ],
      detectionEvent: {
        ability: "cookie-helper",
        confidence: 0.9,
        matched: true
      }
    }
  },
  
  // ============================================================================
  // NEGATIVE TESTS - Should NOT trigger cookie-helper
  // ============================================================================
  
  {
    category: "intent-detection",
    name: "cookie-helper-no-match-code",
    description: "Coding question should not match",
    userPrompt: "How do I write a function?",
    expectedAbility: null,
    expectedConfidence: 0,
    
    assertions: {
      logContains: [
        "❌ No ability matched"
      ],
      logNotContains: [
        "cookie-helper"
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
    name: "cookie-helper-no-match-weather",
    description: "Weather question should not match",
    userPrompt: "What's the weather today?",
    expectedAbility: null,
    expectedConfidence: 0,
    
    assertions: {
      logContains: [
        "❌ No ability matched"
      ],
      logNotContains: [
        "cookie-helper"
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
    name: "cookie-helper-browser-cookie",
    description: "Browser cookie should still match (pattern is broad)",
    userPrompt: "How do I set a browser cookie?",
    expectedAbility: "cookie-helper",
    expectedConfidence: 0.5,
    
    assertions: {
      logContains: [
        "🎯 ABILITY DETECTED",
        "cookie-helper"
      ],
      detectionEvent: {
        ability: "cookie-helper",
        confidence: 0.5,
        matched: true
      }
    }
  }
]

export const cookieHelperContextTests: ContextInjectionTest[] = [
  // ============================================================================
  // CONTEXT INJECTION TESTS
  // ============================================================================
  
  {
    category: "context-injection",
    name: "cookie-helper-context-injected",
    description: "Verify context is injected for cookie-helper",
    userPrompt: "I want to bake cookies",
    expectedAbility: "cookie-helper",
    
    assertions: {
      contextInjected: true,
      systemPromptContains: [
        "# ⚡ Active Ability",
        "cookie-helper",
        "Context Hints:",
        "Available Tools:",
        "Constraints:"
      ],
      contextSections: {
        description: true,
        hints: true,
        tools: true,
        constraints: true
      },
      logContains: [
        "💉 Injecting ability context",
        "✅ Ability context injected"
      ]
    }
  },
  
  {
    category: "context-injection",
    name: "cookie-helper-hints-present",
    description: "Verify baking hints are included",
    userPrompt: "I want to bake cookies",
    expectedAbility: "cookie-helper",
    
    assertions: {
      contextInjected: true,
      systemPromptContains: [
        "User is interested in baking or cookies",
        "Provide helpful baking tips"
      ],
      contextSections: {
        description: true,
        hints: true,
        tools: true,
        constraints: true
      },
      logContains: [
        "Ability context prepared"
      ]
    }
  },
  
  {
    category: "context-injection",
    name: "cookie-helper-constraints-present",
    description: "Verify baking constraints are included",
    userPrompt: "I want to bake cookies",
    expectedAbility: "cookie-helper",
    
    assertions: {
      contextInjected: true,
      systemPromptContains: [
        "Keep responses fun and encouraging",
        "Include temperature and timing information"
      ],
      contextSections: {
        description: true,
        hints: true,
        tools: true,
        constraints: true
      },
      logContains: [
        "Ability context prepared"
      ]
    }
  }
]

export const cookieHelperSuite = {
  category: "cookie-helper",
  description: "Tests for cookie-helper ability (baking and desserts)",
  visionPillar: "Real-World Ability Test",
  status: "implemented" as const,
  tests: [...cookieHelperIntentTests, ...cookieHelperContextTests]
}
