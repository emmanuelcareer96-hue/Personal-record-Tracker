import { z } from "zod";

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const categoryIdSchema = z.preprocess((val) => {
  if (val === null || val === undefined) return null;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed === "" || trimmed === "none" || trimmed === "null" || trimmed === "undefined") {
      return null;
    }
    if (uuidRegex.test(trimmed)) {
      return trimmed;
    }
    // If a legacy mock or invalid slug (e.g. "cat-work") is provided, coerce to null rather than failing
    return null;
  }
  return null;
}, z.string().uuid().nullable().optional());

export const taskPayloadSchema = z.object({
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  due_date: z.string().datetime().nullable().optional(),
});

export const habitPayloadSchema = z.object({
  target_daily: z.number().int().min(1).default(1),
  target_weekly: z.number().int().min(1).default(7),
  habit_type: z.enum(["boolean", "count"]).default("boolean"),
});

export const timePayloadSchema = z.object({
  activity: z.string().min(1, "Activity name is required"),
  start_time: z.string().datetime().optional(),
  end_time: z.string().datetime().optional(),
  duration_minutes: z.number().min(1, "Duration must be at least 1 minute"),
});

export const moneyPayloadSchema = z.object({
  transaction_type: z.enum(["income", "expense"]),
  note: z.string().max(500).optional(),
});

export const journalPayloadSchema = z.object({
  mood: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).nullable().optional(),
  body: z.string().max(10000).optional(),
});

export const createRecordSchema = z.object({
  type: z.enum(["task", "habit", "time", "money", "journal"]),
  category_id: categoryIdSchema,
  occurred_at: z.string().datetime().optional(),
  title: z.string().min(1, "Title is required").max(255),
  numeric_value: z.number().min(0, "Value cannot be negative").nullable().optional(),
  unit: z.string().max(50).nullable().optional(),
  status: z.enum(["todo", "doing", "done"]).nullable().optional(),
  payload: z.union([
    taskPayloadSchema,
    habitPayloadSchema,
    timePayloadSchema,
    moneyPayloadSchema,
    journalPayloadSchema,
    z.record(z.any()),
  ]).default({}),
});

export const updateRecordSchema = createRecordSchema.partial().extend({
  id: z.string().uuid(),
});

export type CreateRecordInput = z.infer<typeof createRecordSchema>;
export type UpdateRecordInput = z.infer<typeof updateRecordSchema>;
