import type { Ability } from "./types"

/**
 * Formats ability context as markdown for injection into agent messages
 */

export class ContextFormatter {
  /**
   * Format ability context as markdown block
   */
  formatAbilityContext(ability: Ability): string {
    const sections: string[] = []

    // Header
    sections.push(`## 🎯 Ability Detected: ${ability.name}`)
    sections.push("")
    sections.push(ability.description)
    sections.push("")

    // Context hints
    if (ability.context?.hints && ability.context.hints.length > 0) {
      sections.push("### 💡 Context Hints:")
      ability.context.hints.forEach(hint => {
        sections.push(`- ${hint}`)
      })
      sections.push("")
    }

    // Available tools
    if (ability.tools && ability.tools.length > 0) {
      sections.push("### 🛠️ Available Tools:")
      ability.tools.forEach(tool => {
        sections.push(`- **${tool.name}**: ${tool.description}`)
      })
      sections.push("")
    }

    // Constraints
    if (ability.context?.constraints && ability.context.constraints.length > 0) {
      sections.push("### ⚠️ Constraints:")
      ability.context.constraints.forEach(constraint => {
        sections.push(`- ${constraint}`)
      })
      sections.push("")
    }

    return sections.join("\n")
  }

  /**
   * Format ability context in compact form
   */
  formatAbilityContextCompact(ability: Ability): string {
    const parts: string[] = [`[${ability.name}]`]

    if (ability.context?.hints) {
      parts.push(ability.context.hints.join("; "))
    }

    if (ability.tools) {
      const toolNames = ability.tools.map(t => t.name).join(", ")
      parts.push(`Tools: ${toolNames}`)
    }

    return parts.join(" | ")
  }

  /**
   * Format a summary of all available abilities
   */
  formatAbilitiesSummary(abilities: Ability[]): string {
    const sections: string[] = []

    sections.push("## 📚 Available Abilities")
    sections.push("")

    abilities.forEach(ability => {
      sections.push(`### ${ability.name}`)
      sections.push(ability.description)
      sections.push("")
    })

    return sections.join("\n")
  }
}
