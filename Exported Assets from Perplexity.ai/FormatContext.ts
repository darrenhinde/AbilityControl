import { Ability } from "../types";

export class FormatContext {
  /**
   * Format an ability into a markdown block for agent context
   */
  formatAbilityContext(ability: Ability): string {
    const lines: string[] = [];

    lines.push("## Ability Detected: " + ability.name);
    lines.push("");
    lines.push(ability.description);
    lines.push("");

    // Add hints
    if (ability.context.hints && ability.context.hints.length > 0) {
      lines.push("### Context Hints:");
      for (const hint of ability.context.hints) {
        lines.push(`- ${hint}`);
      }
      lines.push("");
    }

    // Add tools available for this ability
    if (ability.tools && ability.tools.length > 0) {
      lines.push("### Available Tools:");
      for (const tool of ability.tools) {
        lines.push(`- **${tool.name}**: ${tool.description}`);
      }
      lines.push("");
    }

    // Add constraints
    if (ability.context.constraints && ability.context.constraints.length > 0) {
      lines.push("### Constraints:");
      for (const constraint of ability.context.constraints) {
        lines.push(`- ${constraint}`);
      }
      lines.push("");
    }

    // Add timeout
    if (ability.timeout) {
      lines.push(`### Timeout: ${ability.timeout}ms`);
    }

    return lines.join("\n");
  }

  /**
   * Format ability context in a compact format
   */
  formatAbilityContextCompact(ability: Ability): string {
    const toolNames = ability.tools.map((t) => t.name).join(", ");
    return `[${ability.name}] Available tools: ${toolNames}`;
  }

  /**
   * Format multiple abilities as a summary
   */
  formatAbilitiesSummary(abilities: Ability[]): string {
    const lines: string[] = [];

    lines.push("## Loaded Abilities:");
    lines.push("");

    for (const ability of abilities) {
      lines.push(`- **${ability.name}**: ${ability.description}`);
      lines.push(
        `  Triggers: ${ability.triggers.map((t) => t.pattern).join(", ")}`
      );
      lines.push(
        `  Tools: ${ability.tools.map((t) => t.name).join(", ") || "none"}`
      );
      lines.push("");
    }

    return lines.join("\n");
  }
}
