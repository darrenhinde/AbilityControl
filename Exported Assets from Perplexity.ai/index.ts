import { Plugin, PluginContext, MessageHook } from "@opencode-ai/plugin";
import { GuardrailManager } from "./core/GuardrailManager";

let manager: GuardrailManager;

export const plugin: Plugin = {
  name: "control-guardrails",
  version: "0.1.0",
  description: "Ability-based guardrails for OpenCode agents",

  async initialize(context: PluginContext) {
    try {
      manager = new GuardrailManager(context);
      await manager.initialize();
      context.logger.info("ControlGuardrails initialized successfully");
    } catch (error) {
      context.logger.error("Failed to initialize ControlGuardrails:", error);
      throw error;
    }
  },

  hooks: {
    "message.updated": (async (message, context) => {
      if (!manager) {
        context.logger.warn("GuardrailManager not initialized");
        return;
      }

      try {
        const { shouldInject, ability, formattedContext } =
          await manager.processMessage(message.content);

        if (shouldInject && ability && formattedContext) {
          context.logger.info(
            `[ControlGuardrails] Detected ability trigger: ${ability.name}`
          );

          // Inject context into the message for the agent
          message.context = message.context || "";
          message.context += "\n\n" + formattedContext;
        }
      } catch (error) {
        context.logger.error("Error in ControlGuardrails message hook:", error);
        // Don't throw - let message processing continue
      }
    }) as MessageHook,
  },
};

export { GuardrailManager } from "./core/GuardrailManager";
export * from "./types";
