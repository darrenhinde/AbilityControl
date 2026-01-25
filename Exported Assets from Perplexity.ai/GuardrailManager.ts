import { PluginContext } from "@opencode-ai/plugin";
import { Ability, DetectionResult, ProcessMessageResult } from "../types";
import { LoadAbility } from "../abilities/LoadAbility";
import { DetectTrigger } from "../triggers/DetectTrigger";
import { FormatContext } from "../context/FormatContext";

export class GuardrailManager {
  private context: PluginContext;
  private abilities: Ability[] = [];
  private detectTrigger: DetectTrigger;
  private formatContext: FormatContext;

  constructor(context: PluginContext) {
    this.context = context;
    this.detectTrigger = new DetectTrigger();
    this.formatContext = new FormatContext();
  }

  async initialize(): Promise<void> {
    try {
      const loader = new LoadAbility(this.context.logger);
      this.abilities = await loader.loadAbilities();
      this.context.logger.info(
        `Loaded ${this.abilities.length} abilities from YAML files`
      );
    } catch (error) {
      this.context.logger.error("Failed to load abilities:", error);
      throw error;
    }
  }

  async processMessage(messageContent: string): Promise<ProcessMessageResult> {
    // Detect if message matches any ability trigger
    const detection = this.detectTrigger.detectTrigger(
      messageContent,
      this.abilities
    );

    if (!detection.matched || !detection.ability) {
      return {
        shouldInject: false,
        ability: null,
        formattedContext: null,
      };
    }

    // Format the context for the agent
    const formatted = this.formatContext.formatAbilityContext(
      detection.ability
    );

    return {
      shouldInject: true,
      ability: detection.ability,
      formattedContext: formatted,
    };
  }

  getAbilities(): Ability[] {
    return this.abilities;
  }

  getAbilityByName(name: string): Ability | undefined {
    return this.abilities.find((a) => a.name === name);
  }
}
