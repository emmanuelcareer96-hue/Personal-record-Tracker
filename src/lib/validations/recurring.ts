import { z } from "zod";
import { categoryIdSchema } from "./records";

export const FrequencySchema = z.enum(["daily", "weekly", "monthly"]);
export type Frequency = z.infer<typeof FrequencySchema>;

export const RecurringTemplateSchema = z.object({
  type: z.enum(["task", "habit", "time", "money", "journal"]),
  title: z.string().min(1, "Title is required").max(255),
  category_id: categoryIdSchema,
  numeric_value: z.number().nonnegative().nullable().optional(),
  unit: z.string().max(20).nullable().optional(),
  status: z.enum(["todo", "doing", "done"]).nullable().optional(),
  payload: z.record(z.any()).default({}),
});

export type RecurringTemplate = z.infer<typeof RecurringTemplateSchema>;

export const CreateRecurringRuleSchema = z.object({
  frequency: FrequencySchema,
  record_template: RecurringTemplateSchema,
  next_due_at: z.string().datetime().optional(),
  is_active: z.boolean().default(true),
});

export type CreateRecurringRuleInput = z.infer<typeof CreateRecurringRuleSchema>;

export const UpdateRecurringRuleSchema = z.object({
  frequency: FrequencySchema.optional(),
  record_template: RecurringTemplateSchema.optional(),
  next_due_at: z.string().datetime().optional(),
  is_active: z.boolean().optional(),
});

export type UpdateRecurringRuleInput = z.infer<typeof UpdateRecurringRuleSchema>;
