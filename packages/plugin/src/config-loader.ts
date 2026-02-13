import { readFile } from "fs/promises"
import { existsSync } from "fs"
import { join } from "path"
import { ConfigSchema, DEFAULT_CONFIG, type Config } from "./config-schema"

/**
 * Loads and validates user configuration from .opencode/ability-control/config.json
 */
export class ConfigLoader {
  /**
   * Load configuration from project directory
   * 
   * Looks for .opencode/ability-control/config.json and merges with defaults
   */
  async loadConfig(projectDir: string): Promise<Config> {
    const configPath = join(projectDir, ".opencode", "ability-control", "config.json")
    
    // If no config file exists, return defaults
    if (!existsSync(configPath)) {
      return DEFAULT_CONFIG
    }
    
    try {
      // Read and parse config file
      const configContent = await readFile(configPath, "utf-8")
      const configData = JSON.parse(configContent)
      
      // Validate and merge with defaults
      const config = ConfigSchema.parse(configData)
      
      return config
    } catch (error) {
      // If config is invalid, log error and return defaults
      console.error(`[ability-control] Invalid config file: ${error}`)
      return DEFAULT_CONFIG
    }
  }
  
  /**
   * Check if a built-in ability is enabled
   */
  isBuiltInAbilityEnabled(config: Config, abilityName: string): boolean {
    // If not specified in config, default to enabled
    if (config.builtInAbilities?.[abilityName] === undefined) {
      return true
    }
    
    return config.builtInAbilities[abilityName]
  }
  
  /**
   * Get all ability directories (with home directory expansion)
   * 
   * @param config - User configuration
   * @param opencodeDir - The .opencode directory path (from plugin context)
   */
  getAbilityDirectories(config: Config, opencodeDir: string): string[] {
    const dirs = config.abilityDirectories || ["ability-control/abilities"]
    
    return dirs.map(dir => {
      // Expand ~ to home directory
      if (dir.startsWith("~/")) {
        const homeDir = process.env.HOME || process.env.USERPROFILE || ""
        return join(homeDir, dir.slice(2))
      }
      
      // Absolute paths are used as-is
      if (dir.startsWith("/")) {
        return dir
      }
      
      // Relative paths are resolved from .opencode directory
      // Examples:
      //   "abilities" -> .opencode/abilities/
      //   "ability-control/abilities" -> .opencode/ability-control/abilities/
      return join(opencodeDir, dir)
    })
  }
}
