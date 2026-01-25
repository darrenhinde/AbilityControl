/**
 * Zod schemas for configuration validation
 */

import { z } from 'zod'

export const ConfigSchema = z.object({
  enabled: z.boolean().default(true),
  abilityDirectories: z.array(z.string()).default(['.opencode/ability-control/abilities']),
  builtInAbilities: z.record(z.boolean()).default({}),
  logging: z.object({
    enabled: z.boolean().default(true),
    level: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    directory: z.string().default('.tmp/ability-control'),
  }).default({}),
  execution: z.object({
    maxDepth: z.number().default(1),
    defaultTimeout: z.number().default(30000),
    maxTimeout: z.number().default(300000),
    rateLimit: z.object({
      enabled: z.boolean().default(true),
      maxExecutionsPerMinute: z.number().default(3),
      blockDuration: z.number().default(300000),
    }).default({}),
  }).default({}),
  loopDetection: z.object({
    enabled: z.boolean().default(true),
    agentMessageBlocking: z.boolean().default(true),
    patternDetection: z.boolean().default(true),
    maxConsecutiveAgent: z.number().default(3),
  }).default({}),
})

export type Config = z.infer<typeof ConfigSchema>
