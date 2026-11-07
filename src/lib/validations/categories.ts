import { z } from "zod";

export const categorySchema = z.object({
  type: z.enum(["task", "habit", "time", "money", "journal"]),
  name: z.string().trim().min(1, "Name is required").max(60, "Name cannot exceed 60 characters"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a valid hex color code (e.g. #3b82f6)").default("#64748b"),
  is_archived: z.boolean().default(false),
});

export const updateCategorySchema = categorySchema.partial().extend({
  id: z.string().uuid(),
});

export type CategoryInput = z.infer<typeof categorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
