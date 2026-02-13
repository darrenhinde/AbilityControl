import type { Plugin } from "@opencode-ai/plugin"
import { join, dirname } from "path"
import { AbilityLoader } from "./ability-loader"
import { PatternMatcher } from "./pattern-matcher"
import { ContextFormatter } from "./context-formatter"
import { ContextFileLoader, type LoadedContextFile } from "./context-file-loader"
import { AbilityControlLogger } from "./logger"
import { ConfigLoader } from "./config-loader"
import { WorkflowOrchestrator } from "./workflow/orchestrator"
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
  const fileLoader = new ContextFileLoader()
  const configLoader = new ConfigLoader()
  const orchestrator = new WorkflowOrchestrator()
  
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
  let currentSessionID: string = sessionID // Track current session ID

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
    const opencodeDir = join(directory, ".opencode")
    const abilityDirs = configLoader.getAbilityDirectories(config, opencodeDir)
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
     * ⚠️ ARCHITECTURE UPDATE NEEDED:
     * 
     * CURRENT (Phase 1 - Working but needs refactoring):
     * - Detects ability in chat.message hook
     * - Injects context into user message (hacky)
     * - Context visible in chat history
     * 
     * NEW (Phase 1.1 - Recommended architecture):
     * - Detect ability in chat.message hook
     * - Create ability instance, store in session state
     * - Show toast notification
     * - Do NOT inject context into message
     * - Inject context in experimental.chat.system.transform hook
     * 
     * Benefits:
     * - Cleaner architecture (system prompt injection)
     * - User message unchanged
     * - Context not visible in chat history
     * - Better drift prevention
     * - Instance-based state management
     */
    "chat.message": async (input, output) => {
      await logger.log("debug", "🔧 chat.message hook called", {
        sessionID: input.sessionID,
        messageID: input.messageID,
        partsCount: output.parts.length
      })

      // Update current session ID
      currentSessionID = input.sessionID

      // Get the user's message text from the parts (using any to bypass type checking)
      const parts = output.parts as any[]
      const textPart = parts.find((p: any) => p.type === "text")
      if (!textPart?.text) {
        await logger.log("debug", "No text part found in message")
        return
      }

      const userText = textPart.text as string
      await logger.log("debug", "📝 Processing user message", { text: userText })

      // DRIFT PREVENTION: Check for active workflows before processing new abilities
      const driftCheck = orchestrator.getDriftPrevention().shouldBlockAction(
        input.sessionID,
        userText,
        abilities as any // Type cast - plugin Ability type is compatible with shared Ability type
      )

      if (driftCheck.blocked) {
        await logger.log("warn", "⚠️ Workflow in progress - blocking unrelated action", {
          workflow: driftCheck.workflow?.abilityName,
          currentStep: driftCheck.workflow?.currentStepName,
          userMessage: userText,
          reason: driftCheck.reason
        })

        // Show warning toast to user
        await client.tui.showToast({
          body: {
            title: "⚠️ Workflow In Progress",
            message: driftCheck.suggestion || "Please complete current workflow first",
            variant: "warning"
          }
        }).catch(() => {})

        // Inject warning into message to inform Claude
        const workflow = driftCheck.workflow
        textPart.text = `⚠️ WORKFLOW IN PROGRESS: ${workflow?.abilityName || 'Unknown'}

**Current Step:** ${workflow?.currentStepName || 'Unknown'} (${(workflow?.currentStepIndex ?? 0) + 1}/${workflow?.totalSteps || 0})
**Progress:** ${workflow?.progress || 0}%

${driftCheck.suggestion}

---

**User message:** ${userText}

**IMPORTANT:** Do not start new tasks. Either help with the current workflow or ask the user to cancel it first.`

        await logger.log("info", "✅ Drift prevention warning injected into message")
        return // Don't process new ability detection
      }

      // Detect matching ability
      const detection = matcher.detectTrigger(userText, abilities)
      
      if (detection.matched && detection.ability) {
        const ability = detection.ability
        
        await logger.log("info", "🎯 ABILITY DETECTED in chat.message hook", {
          ability: ability.name,
          confidence: detection.confidence,
          hasWorkflow: !!ability.workflow,
          userMessage: userText
        })

        // CHECK IF ABILITY HAS WORKFLOW
        if (ability.workflow) {
          await logger.log("info", "🔄 Starting workflow execution", {
            ability: ability.name,
            steps: ability.workflow.steps.length,
            enforceOrder: ability.workflow.enforceOrder,
            allowInterruption: ability.workflow.allowInterruption
          })

          try {
            // Start workflow execution
            const result = await orchestrator.startWorkflow(
              ability as any, // Type cast
              input.sessionID,
              detection.extractedParams || {},
              client,
              logger
            )

            if (result.status === 'completed') {
              await logger.log("info", "✅ Workflow completed successfully", {
                workflowId: result.workflowId,
                completedSteps: result.completedSteps,
                duration: result.duration
              })

              await client.tui.showToast({
                body: {
                  title: "✅ Workflow Complete",
                  message: `${ability.name} completed successfully`,
                  variant: "success"
                }
              }).catch(() => {})

              // Inject success message
              textPart.text += `\n\n---\n\n✅ **Workflow Completed:** ${ability.name}\n\n**Steps Completed:** ${result.completedSteps.join(', ')}\n**Duration:** ${Math.round(result.duration / 1000)}s`
            } else if (result.status === 'failed') {
              await logger.log("error", "❌ Workflow failed", {
                workflowId: result.workflowId,
                error: result.error,
                completedSteps: result.completedSteps,
                failedSteps: result.failedSteps
              })

              await client.tui.showToast({
                body: {
                  title: "❌ Workflow Failed",
                  message: result.error || 'Unknown error',
                  variant: "error"
                }
              }).catch(() => {})

              // Inject failure message
              textPart.text += `\n\n---\n\n❌ **Workflow Failed:** ${ability.name}\n\n**Error:** ${result.error}\n**Completed Steps:** ${result.completedSteps.join(', ')}\n**Failed Steps:** ${result.failedSteps.join(', ')}`
            }

            await logger.log("info", "✅ Workflow result injected into message")
            return // Don't inject context for workflow abilities
          } catch (error) {
            await logger.logError("workflow execution", error)
            
            await client.tui.showToast({
              body: {
                title: "❌ Workflow Error",
                message: error instanceof Error ? error.message : 'Unknown error',
                variant: "error"
              }
            }).catch(() => {})

            // Inject error message
            textPart.text += `\n\n---\n\n❌ **Workflow Error:** ${error instanceof Error ? error.message : 'Unknown error'}`
            return
          }
        }

        // STANDARD ABILITY (NO WORKFLOW): Load context and inject
        // Load context files if specified
        let loadedFiles: LoadedContextFile[] = []
        if (ability.context?.files && ability.context.files.length > 0) {
          // Use the ability's source directory for resolving context file paths
          const abilityDir = ability._sourceDir || join(__dirname, "..", "abilities")
          loadedFiles = await fileLoader.loadContextFiles(
            ability.context.files,
            abilityDir
          )
          
          const filesLoaded = loadedFiles.filter(f => f.loaded).length
          const totalTokens = loadedFiles.reduce((sum, f) => sum + f.tokens, 0)
          
          await logger.log("info", "📄 Context files loaded", {
            ability: ability.name,
            filesRequested: ability.context.files.length,
            filesLoaded,
            filesFailed: ability.context.files.length - filesLoaded,
            totalTokens
          })
        }

        // Format the ability context with loaded files
        const context = formatter.formatAbilityContext(ability, loadedFiles)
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

            // Load context files if specified
            let loadedFiles: LoadedContextFile[] = []
            if (ability.context?.files && ability.context.files.length > 0) {
              // Use the ability's source directory for resolving context file paths
              const abilityDir = ability._sourceDir || join(__dirname, "..", "abilities")
              loadedFiles = await fileLoader.loadContextFiles(
                ability.context.files,
                abilityDir
              )
              
              const filesLoaded = loadedFiles.filter(f => f.loaded).length
              const totalTokens = loadedFiles.reduce((sum, f) => sum + f.tokens, 0)
              
              await logger.log("info", "📄 Context files loaded", {
                ability: ability.name,
                filesRequested: ability.context.files.length,
                filesLoaded,
                filesFailed: ability.context.files.length - filesLoaded,
                totalTokens
              })
            }

            // Show toast notification
            await client.tui.showToast({
              body: {
                title: "⚡ Ability Activated",
                message: `${ability.name} (${Math.round(detection.confidence * 100)}% match)`,
                variant: "info"
              }
            }).catch(() => {})

            // Format the ability context with loaded files
            const context = formatter.formatAbilityContext(ability, loadedFiles)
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
     * ✅ RECOMMENDED APPROACH: System Prompt Injection
     * 
     * This is the CORRECT way to inject ability context:
     * - Get active ability instance from session state
     * - Format ability context (hints, tools, constraints)
     * - Inject into output.system (NOT user message)
     * - Include workflow state if active
     * - Include drift prevention warnings if needed
     * 
     * Benefits:
     * - User message unchanged (cleaner)
     * - Context not visible in chat history
     * - Can be updated/removed per turn
     * - Better drift prevention
     * - Cleaner separation of concerns
     * 
     * TODO (Phase 1.1):
     * - Refactor to use AbilityInstanceManager
     * - Get instance from session state (not global variable)
     * - Include workflow state in system prompt
     * - Add drift prevention warnings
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
