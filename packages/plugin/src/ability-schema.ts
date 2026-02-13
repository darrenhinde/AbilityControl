import { z } from "zod"

/**
 * Zod schema for validating ability YAML files
 */

export const TriggerSchema = z.object({
  pattern: z.string(),
  examples: z.array(z.string()).optional()
})

/**
 * Context file schema - references external markdown files
 */
export const ContextFileSchema = z.object({
  path: z.string(),
  description: z.string(),
  conditional: z.string().optional(),  // Future: template expressions for conditional loading
  maxTokens: z.number().optional()     // Future: token limits for large files
})

export const ContextSchema = z.object({
  hints: z.array(z.string()).optional(),
  files: z.array(ContextFileSchema).optional(),  // NEW: External context files
  constraints: z.array(z.string()).optional()
})

export const ToolSchema = z.object({
  name: z.string(),
  description: z.string()
})

export const AbilitySchema = z.object({
  name: z.string(),
  description: z.string(),
  triggers: z.array(TriggerSchema),
  context: ContextSchema.optional(),
  tools: z.array(ToolSchema).optional(),
  timeout: z.number().optional()
})

export type Ability = z.infer<typeof AbilitySchema>
export type ContextFile = z.infer<typeof ContextFileSchema>
