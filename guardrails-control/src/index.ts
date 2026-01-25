import type { Plugin } from "@opencode-ai/plugin"
import { join } from "path"
import { AbilityLoader } from "./ability-loader"
import { PatternMatcher } from "./pattern-matcher"
import { ContextFormatter } from "./context-formatter"
import { GuardrailsLogger } from "./logger"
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
  
  // Initialize logger with session ID
  const sessionID = new Date().toISOString().replace(/[:.]/g, "-")
  const logger = new GuardrailsLogger(directory, sessionID)
  
  let abilities: Ability[] = []
  let currentAbilityContext: string | null = null // Store the current ability context

  // Load abilities from the abilities directory
  try {
    const abilitiesDir = join(directory, "abilities")
    abilities = await loader.loadAbilities(abilitiesDir)
    
    await logger.logAbilitiesLoaded(abilities.length, abilities.map(a => a.name))
  } catch (error) {
    await logger.logError("ability loading", error)
  }

  return {
    /**
     * CRITICAL: Inject ability context into user messages BEFORE they're sent to Claude
     * This hook fires when a message is about to be sent, allowing us to append context
     */
    "chat.message": async (input, output) => {
      await logger.log("debug", "🔧 chat.message hook called", {
        sessionID: input.sessionID,
        messageID: input.messageID,
        partsCount: output.parts.length
      })

      // Get the user's message text from the parts (using any to bypass type checking)
      const parts = output.parts as any[]
      const textPart = parts.find((p: any) => p.type === "text")
      if (!textPart?.text) {
        await logger.log("debug", "No text part found in message")
        return
      }

      const userText = textPart.text as string
      await logger.log("debug", "📝 Processing user message", { text: userText })

      // Detect matching ability
      const detection = matcher.detectTrigger(userText, abilities)
      
      if (detection.matched && detection.ability) {
        const ability = detection.ability
        
        await logger.log("info", "🎯 ABILITY DETECTED in chat.message hook", {
          ability: ability.name,
          confidence: detection.confidence,
          userMessage: userText
        })

        // Format the ability context
        const context = formatter.formatAbilityContext(ability)
        currentAbilityContext = context

        // Show toast notification
        await client.tui.showToast({
          body: {
            title: "🛡️ Guardrail Activated",
            message: `Ability: ${ability.name} (${Math.round(detection.confidence * 100)}% match)`,
            variant: "info"
          }
        }).catch(() => {})

        // INJECT CONTEXT: Append ability context by modifying the existing text part
        textPart.text += `\n\n---\n\n# 🛡️ Active Guardrail Context\n\n${context}\n\n**IMPORTANT**: Follow the context hints above, use the suggested tools, and respect all constraints.`

        await logger.log("info", "✅ Ability context injected into message", {
          newTextLength: textPart.text.length
        })
      }
    },

    /**
     * Event handler for session lifecycle and message detection
     */
    event: async ({ event }) => {
      // Log all events for debugging
      await logger.logEvent(event.type, { eventData: (event as any).data })

      // Show startup toast when session is created
      if (event.type === "session.created") {
        await logger.log("info", "🚀 Session created")
        
        await client.tui.showToast({
          body: {
            title: "🛡️ Guardrails Control Active",
            message: `Loaded ${abilities.length} abilities: ${abilities.map(a => a.name).join(", ")}`,
            variant: "success"
          }
        }).catch(() => {})
      }

      // Detect abilities when user sends a message
      if (event.type === "message.updated") {
        try {
          const messageInfo = (event as any).properties?.info
          
          await logger.log("debug", "message.updated event received", {
            hasInfo: !!messageInfo,
            role: messageInfo?.role,
            messageId: messageInfo?.id
          })
          
          // Only process user messages (role: "user")
          if (messageInfo?.role !== "user") {
            return
          }
          
          // Try to get the actual message content from different possible locations
          let userText = ""
          
          // Option 1: Try to get from content.parts (most likely location)
          if (messageInfo.content?.parts && Array.isArray(messageInfo.content.parts)) {
            const textPart = messageInfo.content.parts.find((p: any) => p.type === "text")
            if (textPart?.text) {
              userText = textPart.text
              await logger.log("debug", "✅ Got message from content.parts", { text: userText })
            }
          }
          
          // Option 2: Try summary.title as fallback
          if (!userText && messageInfo.summary?.title) {
            userText = messageInfo.summary.title
            await logger.log("debug", "⚠️ Using summary.title as fallback", { text: userText })
          }
          
          // Option 3: Try direct text property
          if (!userText && messageInfo.text) {
            userText = messageInfo.text
            await logger.log("debug", "✅ Got message from text property", { text: userText })
          }
          
          if (!userText) {
            await logger.log("debug", "No message text found", {
              availableKeys: Object.keys(messageInfo),
              hasContent: !!messageInfo.content,
              hasSummary: !!messageInfo.summary
            })
            return
          }
          
          await logger.logMessageReceived("user", userText)

          // Log all available patterns for debugging
          await logger.log("debug", "Checking patterns against user message", {
            userMessage: userText,
            availableAbilities: abilities.map(a => ({
              name: a.name,
              patterns: a.triggers.map((t: any) => t.pattern)
            }))
          })

          // Detect matching ability
          const detection = matcher.detectTrigger(userText, abilities)
          
          // Log pattern matching debug info
          await logger.log("debug", "Pattern matching results", {
            debugLog: matcher.getDebugLog()
          })

          if (detection.matched && detection.ability) {
            const ability = detection.ability

            // Log the detection
            await logger.logAbilityDetection(ability.name, detection.confidence, userText)

            // Show toast notification
            await client.tui.showToast({
              body: {
                title: "🛡️ Guardrail Activated",
                message: `Ability: ${ability.name} (${Math.round(detection.confidence * 100)}% match)`,
                variant: "info"
              }
            }).catch(() => {})

            // Format the ability context for logging/future use
            const context = formatter.formatAbilityContext(ability)
            currentAbilityContext = context // Store for injection into system prompt
            await logger.log("info", "Ability context prepared", { context })
            
            // ✅ CONTEXT INJECTION IMPLEMENTED!
            // The ability context is now injected into Claude's system prompt via the
            // "experimental.chat.system.transform" hook (see below).
            //
            // This means Claude will now see and follow the ability's:
            // - Description and purpose
            // - Context hints (what to focus on)
            // - Available tools (what tools to use)
            // - Constraints (what rules to follow)
            //
            // NEXT STEPS:
            // - Implement handler execution (TypeScript functions that run when ability triggers)
            // - Add input validation (Zod schemas to validate user inputs)
            // - Use tool.execute.before to validate tool usage against ability constraints
            // - Add ability-specific permissions and safety checks
          } else {
            await logger.log("info", "❌ No ability matched", {
              userMessage: userText,
              userMessageLength: userText.length,
              abilitiesChecked: abilities.length,
              availablePatterns: abilities.map(a => a.triggers.map((t: any) => t.pattern)).flat()
            })
          }
        } catch (error) {
          await logger.logError("message.updated handler", error)
        }
      }
    },

    /**
     * OPTION 1 (IMPLEMENTED): System Prompt Injection
     * Inject ability context into Claude's system prompt
     * This is the cleanest approach - the ability context becomes part of Claude's instructions
     */
    "experimental.chat.system.transform": async (input, output) => {
      await logger.log("debug", "🔧 chat.system.transform hook called", {
        sessionID: input.sessionID,
        hasAbilityContext: !!currentAbilityContext,
        currentSystemLength: output.system.length
      })
      
      if (currentAbilityContext) {
        await logger.log("info", "💉 Injecting ability context into system prompt", {
          sessionID: input.sessionID,
          contextLength: currentAbilityContext.length
        })
        
        // Append ability context to the system prompt
        output.system.push(`
# 🛡️ Active Guardrail

${currentAbilityContext}

**IMPORTANT**: Follow the context hints, use the available tools, and respect the constraints listed above.
`)
        
        await logger.log("info", "✅ Ability context injected successfully", {
          newSystemLength: output.system.length
        })
      } else {
        await logger.log("debug", "No ability context to inject")
      }
    },

    /**
     * Optional: Hook into tool execution to validate against ability constraints
     */
    "tool.execute.before": async (input, output) => {
      // Future: Validate tool usage against current ability constraints
      await logger.log("debug", `Tool execution: ${input.tool}`)
    },

    /**
     * Experimental: Inject ability context during session compaction
     * This ensures ability context is preserved when the session is compacted
     */
    "experimental.session.compacting": async (input, output) => {
      if (currentAbilityContext) {
        await logger.log("info", "Injecting ability context into compaction")
        
        // Inject the current ability context into the compaction prompt
        output.context.push(`
## 🛡️ Active Guardrail Context

The following ability was detected and should be considered in the continuation:

${currentAbilityContext}
`)
      }
    }
  }
}

// Default export for OpenCode
export default GuardrailsControl

// Export types only for external use (no class exports to avoid plugin loader issues)
export type { Trigger, ContextHints, Tool, DetectionResult, ProcessMessageResult } from "./types"
export type { Ability } from "./ability-schema"
