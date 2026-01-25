import { z } from "zod";
import { Ability } from "../types";

const TriggerSchema = z.object({
  pattern: z.string().min(1, "Pattern is required"),
  examples: z.array(z.string()).optional().default([]),
});

const ToolSchema = z.object({
  name: z.string().min(1, "Tool name is required"),
  description: z.string().min(1, "Tool description is required"),
});

const ContextSchema = z.object({
  hints: z.array(z.string()).optional().default([]),
  constraints: z.array(z.string()).optional().default([]),
});

export const AbilitySchema = z.object({
  name: z.string().min(1, "Ability name is required"),
  description: z.string().min(1, "Ability description is required"),
  triggers: z
    .array(TriggerSchema)
    .min(1, "At least one trigger is required"),
  context: ContextSchema.optional().default({ hints: [], constraints: [] }),
  tools: z.array(ToolSchema).optional().default([]),
  timeout: z.number().optional().default(30000),
}) as z.ZodType<Ability>;
