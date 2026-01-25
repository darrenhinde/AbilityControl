/**
 * Context Injection Tests
 * 
 * Vision Pillar 2: Context Injection
 * Tests system prompt modification, context formatting, and injection timing
 */

import type { ContextInjectionTest } from '../../../core/types/test.types.js'

export const contextInjectionTests: ContextInjectionTest[] = [
  // ============================================================================
  // POSITIVE TESTS - Context should be injected
  // ============================================================================
  
  {
    category: "context-injection",
    name: "explore-ability-context-injected",
    description: "Verify context is injected for explore-codebase ability",
    userPrompt: "Explore the codebase",
    expectedAbility: "explore-codebase",
    
    assertions: {
      contextInjected: true,
      systemPromptContains: [
        "# ⚡ Active Ability",
        "explore-codebase",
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
        "💉 Injecting ability context into system prompt",
        "✅ Ability context injected successfully"
      ]
    }
  },
  
  {
    category: "context-injection",
    name: "context-includes-description",
    description: "Verify ability description is in context",
    userPrompt: "Explore the codebase",
    expectedAbility: "explore-codebase",
    
    assertions: {
      contextInjected: true,
      systemPromptContains: [
        "Detects when users want to explore, navigate, or understand the codebase"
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
    name: "context-includes-hints",
    description: "Verify context hints are included",
    userPrompt: "Explore the codebase",
    expectedAbility: "explore-codebase",
    
    assertions: {
      contextInjected: true,
      systemPromptContains: [
        "Start by examining directory structure and README files",
        "Identify major modules and their responsibilities"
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
    name: "context-includes-tools",
    description: "Verify available tools are listed",
    userPrompt: "Explore the codebase",
    expectedAbility: "explore-codebase",
    
    assertions: {
      contextInjected: true,
      systemPromptContains: [
        "glob",
        "read",
        "grep"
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
    name: "context-includes-constraints",
    description: "Verify constraints are included",
    userPrompt: "Explore the codebase",
    expectedAbility: "explore-codebase",
    
    assertions: {
      contextInjected: true,
      systemPromptContains: [
        "Focus on getting an overview first before deep diving",
        "Keep explanations concise and readable"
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
  
  // ============================================================================
  // NEGATIVE TESTS - Context should NOT be injected
  // ============================================================================
  
  {
    category: "context-injection",
    name: "no-injection-when-no-match",
    description: "No context injection when no ability matches",
    userPrompt: "What is the weather?",
    expectedAbility: null,
    
    assertions: {
      contextInjected: false,
      systemPromptContains: [],
      contextSections: {
        description: false,
        hints: false,
        tools: false,
        constraints: false
      },
      logContains: [
        "No ability context to inject"
      ],
      logNotContains: [
        "💉 Injecting ability context"
      ]
    }
  },
  
  // ============================================================================
  // TIMING TESTS
  // ============================================================================
  
  {
    category: "context-injection",
    name: "injection-timing-before-ai-response",
    description: "Context injected before AI processes message",
    userPrompt: "Explore the codebase",
    expectedAbility: "explore-codebase",
    
    assertions: {
      contextInjected: true,
      systemPromptContains: [
        "# ⚡ Active Ability"
      ],
      contextSections: {
        description: true,
        hints: true,
        tools: true,
        constraints: true
      },
      logContains: [
        "🔧 chat.message hook called",
        "🎯 ABILITY DETECTED in chat.message hook",
        "✅ Ability context injected into message"
      ]
    }
  },
  
  // ============================================================================
  // FORMAT VALIDATION
  // ============================================================================
  
  {
    category: "context-injection",
    name: "context-format-markdown",
    description: "Context is formatted as valid markdown",
    userPrompt: "Explore the codebase",
    expectedAbility: "explore-codebase",
    
    assertions: {
      contextInjected: true,
      systemPromptContains: [
        "## 🎯 Ability Detected:",
        "### 💡 Context Hints:",
        "### 🛠️ Available Tools:",
        "### ⚠️ Constraints:"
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

export const contextInjectionSuite = {
  category: "context-injection",
  description: "Tests for context injection into system prompt",
  visionPillar: "Pillar 2: Context Injection",
  status: "implemented" as const,
  tests: contextInjectionTests
}
