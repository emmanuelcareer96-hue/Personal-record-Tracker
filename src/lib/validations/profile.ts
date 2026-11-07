import { z } from "zod";

export const profileUpdateSchema = z.object({
  timezone: z.string().min(1, "Timezone is required"),
  week_start_day: z.union([z.literal(0), z.literal(1)]).default(1),
  currency: z.string().length(3, "Currency must be 3-letter ISO code (e.g. USD)").toUpperCase().default("USD"),
  email_digest_weekly: z.boolean().default(false),
  email_digest_monthly: z.boolean().default(false),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
