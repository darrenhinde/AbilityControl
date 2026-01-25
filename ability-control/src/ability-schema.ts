import { z } from "zod"

/**
 * Zod schema for validating ability YAML files
 */

export const TriggerSchema = z.object({
  pattern: z.string(),
  examples: z.array(z.string()).optional()
})

export const ContextSchema = z.object({
  hints: z.array(z.string()).optional(),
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
