import { addDays, addWeeks, addMonths, parseISO } from "date-fns";
import { Frequency, RecurringTemplate } from "@/lib/validations/recurring";
import { createServiceClient } from "@/lib/supabase/service";
import { recomputeAllRollupsForDate } from "@/lib/rollups/engine";

/**
 * Calculates the next due timestamp based on current due date and frequency
 */
export function calculateNextDueDate(
  currentDueDate: Date | string,
  frequency: Frequency
): string {
  const current = typeof currentDueDate === "string" ? parseISO(currentDueDate) : currentDueDate;

  let nextDate: Date;
  switch (frequency) {
    case "daily":
      nextDate = addDays(current, 1);
      break;
    case "weekly":
      nextDate = addWeeks(current, 1);
      break;
    case "monthly":
      nextDate = addMonths(current, 1);
      break;
    default:
      nextDate = addDays(current, 1);
  }

  return nextDate.toISOString();
}

/**
 * Processes all due recurring rules and instantiates concrete records
 * Can be run for a single user (e.g., from UI button) or system-wide (e.g., via cron)
 */
export async function processDueRecurringRules(userId?: string): Promise<{
  processed: number;
  createdRecords: string[];
}> {
  const supabase = createServiceClient();
  const nowIso = new Date().toISOString();

  let query = (supabase as any)
    .from("recurring_rules")
    .select("*")
    .eq("is_active", true)
    .lte("next_due_at", nowIso);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data: dueRules, error } = await query;

  if (error || !dueRules) {
    console.error("[Recurring Engine Error] Failed to query due rules:", error);
    return { processed: 0, createdRecords: [] };
  }

  const createdRecords: string[] = [];

  for (const rule of dueRules) {
    const template = rule.record_template as RecurringTemplate;
    const occurredAt = rule.next_due_at;

    try {
      // 1. Insert instantiated record
      const { data: newRecord, error: insertErr } = await (supabase as any)
        .from("records")
        .insert({
          user_id: rule.user_id,
          type: template.type,
          title: template.title,
          category_id: template.category_id || null,
          numeric_value: template.numeric_value ?? null,
          unit: template.unit ?? null,
          status: template.status || (template.type === "task" ? "todo" : null),
          payload: template.payload || {},
          occurred_at: occurredAt,
        })
        .select("id")
        .single();

      if (insertErr || !newRecord) {
        console.error(`[Recurring Rule ${rule.id}] Insert failed:`, insertErr);
        continue;
      }

      createdRecords.push(newRecord.id);

      // 2. Advance next_due_at
      const nextDue = calculateNextDueDate(rule.next_due_at, rule.frequency);
      await (supabase as any)
        .from("recurring_rules")
        .update({
          next_due_at: nextDue,
          updated_at: new Date().toISOString(),
        })
        .eq("id", rule.id);

      // 3. Trigger rollup recomputation for affected date
      const dateStr = occurredAt.substring(0, 10);
      await recomputeAllRollupsForDate(rule.user_id, dateStr);
    } catch (err) {
      console.error(`[Recurring Rule ${rule.id}] Exception:`, err);
    }
  }

  return {
    processed: dueRules.length,
    createdRecords,
  };
}
