import type { Ability } from "./types"
import type { LoadedContextFile } from "./context-file-loader"

/**
 * Formats ability context as markdown for injection into agent messages
 */

export class ContextFormatter {
  /**
   * Format ability context as markdown block
   * 
   * @param ability - Ability definition
   * @param loadedFiles - Optional loaded context files
   * @returns Formatted markdown context
   */
  formatAbilityContext(ability: Ability, loadedFiles?: LoadedContextFile[]): string {
    const sections: string[] = []

    // Header
    sections.push(`## 🎯 Ability Detected: ${ability.name}`)
    sections.push("")
    sections.push(ability.description)
    sections.push("")

    // Context hints (inline guidance)
    if (ability.context?.hints && ability.context.hints.length > 0) {
      sections.push("### 💡 Context Hints:")
      ability.context.hints.forEach(hint => {
        sections.push(`- ${hint}`)
      })
      sections.push("")
    }

    // Context files (loaded content)
    if (loadedFiles && loadedFiles.length > 0) {
      sections.push("### 📄 Context Files:")
      sections.push("")
      
      loadedFiles.forEach(({ file, content, loaded, error }) => {
        if (loaded) {
          sections.push(`#### ${file.description}`)
          sections.push("")
          sections.push(content)
          sections.push("")
        } else {
          sections.push(`⚠️ **Failed to load**: ${file.path}`)
          sections.push(`Error: ${error}`)
          sections.push("")
        }
      })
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
