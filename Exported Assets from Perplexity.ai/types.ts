import { Message, PluginContext } from "@opencode-ai/plugin";

export interface Ability {
  name: string;
  description: string;
  triggers: Trigger[];
  context: {
    hints: string[];
    constraints: string[];
  };
  tools: {
    name: string;
    description: string;
  }[];
  timeout?: number;
}

export interface Trigger {
  pattern: string;
  examples: string[];
}

export interface DetectionResult {
  matched: boolean;
  ability: Ability | null;
  confidence: number;
  extractedParams?: Record<string, string>;
}

export interface ProcessMessageResult {
  shouldInject: boolean;
  ability: Ability | null;
  formattedContext: string | null;
}

export interface AbilityContextFormatted {
  block: string;
  ability: Ability;
}

export { Message, PluginContext };
