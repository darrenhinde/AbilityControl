/**
 * Zod schemas for ability validation
 */

import { z } from 'zod'

export const TriggerSchema = z.object({
  pattern: z.string(),
  confidence: z.number().min(0).max(1).optional(),
  examples: z.array(z.string()).optional(),
  exclude: z.array(z.string()).optional(),
  requires: z.array(z.string()).optional(),
  boostIf: z.array(z.string()).optional(),
  penalizeIf: z.array(z.string()).optional(),
})

export const ToolSchema = z.object({
  name: z.string(),
  description: z.string(),
})

export const ContextDefinitionSchema = z.object({
  files: z.array(z.string()).optional(),
  hints: z.array(z.string()).optional(),
})

export const ConditionalContextSchema = ContextDefinitionSchema.extend({
  when: z.string(),
  tools: z.array(ToolSchema).optional(),
})

export const ContextSchema = z.object({
  always: ContextDefinitionSchema.optional(),
  conditional: z.array(ConditionalContextSchema).optional(),
  tools: z.array(ToolSchema).optional(),
  constraints: z.array(z.string()).optional(),
})

export const HandlerSchema = z.object({
  file: z.string(),
  function: z.string(),
  params: z.record(z.any()).optional(),
  timeout: z.number().optional(),
})

export const ConfirmationOptionSchema = z.object({
  label: z.string(),
  value: z.string(),
  action: z.enum(['continue', 'stop'])
})

export const WorkflowStepFailureHandlerSchema = z.object({
  action: z.enum(['stop', 'rollback', 'continue']),
  message: z.string().optional(),
  rollbackHandler: z.string().optional()
})

export const WorkflowStepSuccessHandlerSchema = z.object({
  message: z.string().optional(),
  continueToNext: z.boolean().optional()
})

export const WorkflowStepSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  required: z.boolean().optional(),
  type: z.enum(['handler', 'user-confirmation', 'subagent']).optional(),
  
  // Handler execution
  handler: z.string().optional(),
  timeout: z.number().optional(),
  
  // User confirmation
  prompt: z.string().optional(),
  options: z.array(ConfirmationOptionSchema).optional(),
  
  // Sub-agent delegation
  subagent: z.string().optional(),
  subagentPrompt: z.string().optional(),
  
  // Failure/success handling
  on_failure: WorkflowStepFailureHandlerSchema.optional(),
  on_success: WorkflowStepSuccessHandlerSchema.optional(),
  
  // Legacy fields
  depends_on: z.array(z.string()).optional(),
  params: z.record(z.any()).optional(),
  estimatedDuration: z.number().optional(),
})

export const WorkflowSchema = z.object({
  // Enforcement settings
  enforceOrder: z.boolean().optional(),
  allowInterruption: z.boolean().optional(),
  allowDeviation: z.boolean().optional(),
  
  // Legacy/optional settings
  trackProgress: z.boolean().optional(),
  createTask: z.boolean().optional(),
  
  // Steps
  steps: z.array(WorkflowStepSchema),
})

export const PermissionsSchema = z.object({
  allowedTools: z.array(z.string()).optional(),
  allowedPaths: z.array(z.string()).optional(),
  deniedPaths: z.array(z.string()).optional(),
  requireConfirmation: z.boolean().optional(),
})

export const DependenciesSchema = z.object({
  abilities: z.array(z.string()).optional(),
  skills: z.array(z.string()).optional(),
  npm: z.array(z.string()).optional(),
})

export const MetadataSchema = z.object({
  author: z.string().optional(),
  license: z.string().optional(),
  repository: z.string().optional(),
  tags: z.array(z.string()).optional(),
  dependencies: DependenciesSchema.optional(),
})

export const AbilitySchema = z.object({
  name: z.string(),
  version: z.string(),
  description: z.string(),
  triggers: z.array(TriggerSchema),
  context: ContextSchema.optional(),
  handler: HandlerSchema.optional(),
  workflow: WorkflowSchema.optional(),
  permissions: PermissionsSchema.optional(),
  metadata: MetadataSchema.optional(),
})
