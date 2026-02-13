import { readdir, readFile } from "fs/promises"
import { existsSync } from "fs"
import { join } from "path"
import YAML from "yaml"
import { AbilitySchema } from "./ability-schema"
import type { Ability } from "./types"

/**
 * Loads and validates ability definitions from YAML files
 */

export class AbilityLoader {
  /**
   * Load all ability files from a directory
   */
  async loadAbilities(directory: string): Promise<Ability[]> {
    const abilities: Ability[] = []

    try {
      const files = await readdir(directory)
      const abilityFiles = files.filter(f => f.endsWith(".ability.yaml") || f.endsWith(".ability.yml"))

      for (const file of abilityFiles) {
        try {
          const ability = await this.loadAbility(join(directory, file))
          // Track source directory for context file resolution
          ability._sourceDir = directory
          abilities.push(ability)
        } catch (error) {
          // Silently skip invalid ability files
        }
      }
    } catch (error) {
      // Silently fail if directory doesn't exist
    }

    return abilities
  }

  /**
   * Load abilities from multiple directories
   * Later directories override earlier ones if they have the same name
   */
  async loadAbilitiesFromDirectories(directories: string[]): Promise<Ability[]> {
    const abilityMap = new Map<string, Ability>()

    for (const directory of directories) {
      if (!existsSync(directory)) {
        continue
      }

      const abilities = await this.loadAbilities(directory)
      
      // Add to map (later directories override earlier ones)
      for (const ability of abilities) {
        abilityMap.set(ability.name, ability)
      }
    }

    return Array.from(abilityMap.values())
  }

  /**
   * Filter abilities based on enabled/disabled configuration
   */
  filterAbilities(abilities: Ability[], enabledMap: Record<string, boolean>): Ability[] {
    return abilities.filter(ability => {
      // If not in config, default to enabled
      if (enabledMap[ability.name] === undefined) {
        return true
      }
      
      return enabledMap[ability.name]
    })
  }

  /**
   * Load and validate a single ability file
   */
  async loadAbility(filePath: string): Promise<Ability> {
    const content = await readFile(filePath, "utf-8")
    const data = YAML.parse(content)

    // Validate with Zod schema
    const validated = AbilitySchema.parse(data)

    return validated
  }

  /**
   * Validate ability data without loading from file
   */
  validateAbility(data: unknown): Ability {
    return AbilitySchema.parse(data)
  }
}
