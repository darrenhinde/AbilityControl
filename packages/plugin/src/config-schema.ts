import { z } from "zod"

/**
 * Configuration schema for Ability Control
 * 
 * Defines the structure of .abilities/config.json
 */

export const ConfigSchema = z.object({
  version: z.string().default("1.0.0"),
  
  // Control which built-in abilities are enabled
  builtInAbilities: z.record(z.boolean()).optional().default({}),
  
  // Directories to load custom abilities from (relative to .opencode directory)
  abilityDirectories: z.array(z.string()).optional().default(["ability-control/abilities"]),
  
  // Handler execution settings
  handlers: z.object({
    enabled: z.boolean().default(false),
    timeout: z.number().default(30000),
    allowedTools: z.array(z.string()).optional().default(["bash", "read", "write", "glob", "grep"])
  }).optional().default({}),
  
  // Validation settings
  validation: z.object({
    enabled: z.boolean().default(false),
    strictMode: z.boolean().default(false)
  }).optional().default({}),
  
  // Logging configuration
  logging: z.object({
    level: z.enum(["debug", "info", "warn", "error"]).default("info"),
    directory: z.string().default(".tmp/ability-control")
  }).optional().default({})
})

export type Config = z.infer<typeof ConfigSchema>

/**
 * Default configuration
 */
export const DEFAULT_CONFIG: Config = {
  version: "1.0.0",
  builtInAbilities: {},
  abilityDirectories: ["ability-control/abilities"],
  handlers: {
    enabled: false,
    timeout: 30000,
    allowedTools: ["bash", "read", "write", "glob", "grep"]
  },
  validation: {
    enabled: false,
    strictMode: false
  },
  logging: {
    level: "info",
    directory: ".tmp/ability-control"
  }
}
