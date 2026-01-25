import type { Plugin } from "@opencode-ai/plugin"
import { join } from "path"
import { AbilityLoader } from "./ability-loader"
import { PatternMatcher } from "./pattern-matcher"
import { ContextFormatter } from "./context-formatter"
import type { Ability } from "./types"

/**
 * GuardrailsControl - Ability-based guardrails for OpenCode
 * 
 * Detects user intent patterns and injects helpful context into agent messages.
 */

const GuardrailsControl: Plugin = async (ctx) => {
  const { client, directory } = ctx
  const loader = new AbilityLoader()
  const matcher = new PatternMatcher()
  const formatter = new ContextFormatter()
  
  let abilities: Ability[] = []

  // Load abilities from the abilities directory
  try {
    const abilitiesDir = join(directory, "abilities")
    abilities = await loader.loadAbilities(abilitiesDir)
    
    console.log(`[guardrails-control] Loaded ${abilities.length} abilities`, {
      abilities: abilities.map(a => a.name),
      directory: abilitiesDir
    })
  } catch (error) {
    console.warn(`[guardrails-control] Failed to load abilities, using empty set`, {
      error: String(error)
    })
  }

  return {
    /**
     * Show startup toast when session is created
     */
    event: async ({ event }) => {
      if (event.type === "session.created") {
        await client.tui.showToast({
          body: {
            title: "🛡️ Guardrails Control Active",
            message: `Loaded ${abilities.length} abilities: ${abilities.map(a => a.name).join(", ")}`,
            variant: "success"
          }
        }).catch(() => {})
        
        console.log(`[guardrails-control] Session started with ${abilities.length} abilities`)
      }
    },

    /**
     * Hook into chat messages to detect patterns and inject context
     */
    "chat.message": async (input, output) => {
      try {
        // Get the message content from parts
        const textParts = output.parts.filter((p: any) => p.type === "text")
        if (textParts.length === 0) return
        
        const message = textParts.map((p: any) => p.text).join("\n")

        // Detect matching ability
        const detection = matcher.detectTrigger(message, abilities)

        if (detection.matched && detection.ability) {
          const ability = detection.ability

          // Log the detection
          console.log(`[guardrails-control] Detected ability: ${ability.name}`, {
            confidence: detection.confidence,
            message: message.substring(0, 100)
          })

          // Show toast notification
          await client.tui.showToast({
            body: {
              title: "🛡️ Guardrail Activated",
              message: `Ability: ${ability.name} (${Math.round(detection.confidence * 100)}% match)`,
              variant: "info"
            }
          }).catch(() => {})

          // Format and inject context
          const context = formatter.formatAbilityContext(ability)
          
          // Find the first text part and append context to it
          const firstTextPart = textParts[0] as any
          firstTextPart.text = firstTextPart.text + "\n\n" + context

          console.log(`[guardrails-control] Context injected for ability: ${ability.name}`)
        }
      } catch (error) {
        console.error(`[guardrails-control] Error in message hook`, {
          error: String(error)
        })
      }
    },

    /**
     * Optional: Hook into tool execution to validate against ability constraints
     */
    "tool.execute.before": async (input, output) => {
      // Future: Validate tool usage against current ability constraints
      // For now, just log tool usage
      console.log(`[guardrails-control] Tool execution: ${input.tool}`)
    }
  }
}

// Default export for OpenCode
export default GuardrailsControl

// Export types only for external use (no class exports to avoid plugin loader issues)
export type { Trigger, ContextHints, Tool, DetectionResult, ProcessMessageResult } from "./types"
export type { Ability } from "./ability-schema"
