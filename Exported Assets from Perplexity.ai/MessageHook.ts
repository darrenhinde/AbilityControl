import { Message, PluginContext } from "../types";
import { GuardrailManager } from "../core/GuardrailManager";

export interface MessageHookOptions {
  injectContext?: boolean;
  logDetections?: boolean;
}

export async function messageHook(
  message: Message,
  manager: GuardrailManager,
  context: PluginContext,
  options: MessageHookOptions = { injectContext: true, logDetections: true }
): Promise<void> {
  try {
    // Check if this is a user message (not system or assistant)
    if (message.role !== "user") {
      return;
    }

    // Process the message
    const { shouldInject, ability, formattedContext } =
      await manager.processMessage(message.content);

    if (options.logDetections && ability) {
      context.logger.info(
        `[ControlGuardrails] Detected ability: ${ability.name}`
      );
    }

    // Inject context if needed
    if (options.injectContext && shouldInject && formattedContext) {
      // Initialize context field if it doesn't exist
      if (!message.context) {
        message.context = "";
      }

      // Append the ability context
      message.context += "\n\n" + formattedContext;
    }
  } catch (error) {
    context.logger.error(
      "[ControlGuardrails] Error in message hook:",
      error instanceof Error ? error.message : String(error)
    );
    // Don't throw - let message processing continue
  }
}
