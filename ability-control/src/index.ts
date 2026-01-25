import type { Plugin } from "@opencode-ai/plugin"
import { join } from "path"
import { AbilityLoader } from "./ability-loader"
import { PatternMatcher } from "./pattern-matcher"
import { ContextFormatter } from "./context-formatter"
import { AbilityControlLogger } from "./logger"
import { ConfigLoader } from "./config-loader"
import { AbilityInitializer } from "./initializer"
import type { Ability } from "./types"

/**
 * AbilityControl - Intent-driven orchestration for AI agents
 * 
 * Detects user intent patterns, injects context, and executes custom workflows.
 */

const AbilityControl: Plugin = async (ctx) => {
  const { client, directory } = ctx
  const loader = new AbilityLoader()
  const matcher = new PatternMatcher()
  const formatter = new ContextFormatter()
  const configLoader = new ConfigLoader()
  const initializer = new AbilityInitializer()
  
  // Initialize .abilities directory if needed (first run)
  const initResult = await initializer.initialize(directory)
  
  if (initResult.created) {
    // Show welcome message on first run
    await client.tui.showToast({
      body: {
        title: "⚡ Ability Control Initialized",
        message: "Created .abilities/ directory. Check .abilities/README.md to get started!",
        variant: "success"
      }
    }).catch(() => {})
  }
  
  // Load user configuration
  const config = await configLoader.loadConfig(directory)
  
  // Initialize logger with session ID and config
  const sessionID = new Date().toISOString().replace(/[:.]/g, "-")
  const logger = new AbilityControlLogger(directory, sessionID)
  
  await logger.log("info", "📋 Configuration loaded", {
    builtInAbilities: config.builtInAbilities,
    abilityDirectories: config.abilityDirectories,
    handlersEnabled: config.handlers?.enabled,
    validationEnabled: config.validation?.enabled
  })
  
  let abilities: Ability[] = []
  let currentAbilityContext: string | null = null // Store the current ability context

  // Load abilities from multiple sources
  try {
    // 1. Load built-in abilities from plugin
    const builtInDir = join(__dirname, "..", "abilities")
    const builtInAbilities = await loader.loadAbilities(builtInDir)
    
    // Filter built-in abilities based on config
    const enabledBuiltInAbilities = loader.filterAbilities(
      builtInAbilities,
      config.builtInAbilities || {}
    )
    
    await logger.log("info", "✅ Built-in abilities loaded", {
      total: builtInAbilities.length,
      enabled: enabledBuiltInAbilities.length,
      disabled: builtInAbilities.length - enabledBuiltInAbilities.length,
      abilities: enabledBuiltInAbilities.map(a => a.name)
    })
    
    // 2. Load custom abilities from configured directories
    const abilityDirs = configLoader.getAbilityDirectories(config, directory)
    const customAbilities = await loader.loadAbilitiesFromDirectories(abilityDirs)
    
    await logger.log("info", "✅ Custom abilities loaded", {
      directories: abilityDirs,
      count: customAbilities.length,
      abilities: customAbilities.map(a => a.name)
    })
    
    // 3. Merge abilities (custom abilities override built-in)
    const abilityMap = new Map<string, Ability>()
    
    // Add built-in first
    for (const ability of enabledBuiltInAbilities) {
      abilityMap.set(ability.name, ability)
    }
    
    // Add custom (overrides built-in)
    for (const ability of customAbilities) {
      abilityMap.set(ability.name, ability)
    }
    
    abilities = Array.from(abilityMap.values())
    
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
            title: "⚡ Ability Activated",
            message: `${ability.name} (${Math.round(detection.confidence * 100)}% match)`,
            variant: "info"
          }
        }).catch(() => {})

        // INJECT CONTEXT: Append ability context by modifying the existing text part
        textPart.text += `\n\n---\n\n# ⚡ Active Ability Context\n\n${context}\n\n**IMPORTANT**: Follow the context hints above, use the suggested tools, and respect all constraints.`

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
            title: "⚡ Ability Control Active",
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
                title: "⚡ Ability Activated",
                message: `${ability.name} (${Math.round(detection.confidence * 100)}% match)`,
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
# ⚡ Active Ability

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
## ⚡ Active Ability Context

The following ability was detected and should be considered in the continuation:

${currentAbilityContext}
`)
      }
    }
  }
}

// Default export for OpenCode
export default AbilityControl

// Export types only for external use (no class exports to avoid plugin loader issues)
export type { Trigger, ContextHints, Tool, DetectionResult, ProcessMessageResult } from "./types"
export type { Ability } from "./ability-schema"
