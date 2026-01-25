import { readdir, readFile } from "fs/promises"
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
          abilities.push(ability)
        } catch (error) {
          console.error(`Failed to load ability from ${file}:`, error)
        }
      }
    } catch (error) {
      console.error(`Failed to read abilities directory ${directory}:`, error)
    }

    return abilities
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
