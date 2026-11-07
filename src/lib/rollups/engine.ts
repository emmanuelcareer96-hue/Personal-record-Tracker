import { createClient } from "@/lib/supabase/server";
import { getUtcBoundsForLocalDate, getTodayDateInTimezone } from "@/lib/utils/dates";
import { getWeekBounds, getMonthBounds } from "./periods";
import { aggregateRecords, PeriodSummaryMetrics } from "./aggregator";
import { EnrichedRecord, Summary, PeriodType } from "@/types/records";
import { getUserProfile } from "@/lib/services/records";

/**
 * Computes and atomically upserts a summary into the database.
 * Strictly idempotent: re-running yields identical results without duplicates.
 */
export async function computeAndStoreRollup(
  userId: string,
  periodType: PeriodType,
  periodStart: string,
  periodEnd: string,
  startUtc: string,
  endUtc: string
): Promise<Summary> {
  const supabase = await createClient();

  // Query records in this window
  const { data: recordsData, error: recordsError } = await supabase
    .from("records")
    .select(`
      *,
      category:categories(id, user_id, type, name, color, is_archived, created_at, updated_at)
    `)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .gte("occurred_at", startUtc)
    .lt("occurred_at", endUtc);

  if (recordsError) {
    throw new Error(`Failed to query records for rollup: ${recordsError.message}`);
  }

  const records = (recordsData || []) as unknown as EnrichedRecord[];
  const metrics: PeriodSummaryMetrics = aggregateRecords(records);

  // Idempotent Upsert into summaries table
  const { data: summaryData, error: summaryError } = await (supabase as any)
    .from("summaries")
    .upsert(
      {
        user_id: userId,
        period_type: periodType,
        period_start: periodStart,
        period_end: periodEnd,
        metrics: metrics as any,
        computed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "user_id,period_type,period_start",
      }
    )
    .select()
    .single();

  if (summaryError) {
    throw new Error(`Failed to upsert summary: ${summaryError.message}`);
  }

  return summaryData as Summary;
}

/**
 * Recomputes all three periods (Day, containing Week, containing Month) for a specific date
 */
export async function recomputeAllRollupsForDate(
  userId: string,
  targetDateStr: string
): Promise<{
  day: Summary;
  week: Summary;
  month: Summary;
}> {
  const profile = await getUserProfile(userId);
  const timezone = profile.timezone || "UTC";
  const weekStartDay = profile.week_start_day ?? 1;

  // 1. Day Rollup
  const dayBounds = getUtcBoundsForLocalDate(targetDateStr, timezone);
  const daySummary = await computeAndStoreRollup(
    userId,
    "day",
    targetDateStr,
    targetDateStr,
    dayBounds.startUtc,
    dayBounds.endUtc
  );

  // 2. Week Rollup
  const weekBounds = getWeekBounds(targetDateStr, weekStartDay, timezone);
  const weekSummary = await computeAndStoreRollup(
    userId,
    "week",
    weekBounds.periodStart,
    weekBounds.periodEnd,
    weekBounds.startUtc,
    weekBounds.endUtc
  );

  // 3. Month Rollup
  const monthBounds = getMonthBounds(targetDateStr, timezone);
  const monthSummary = await computeAndStoreRollup(
    userId,
    "month",
    monthBounds.periodStart,
    monthBounds.periodEnd,
    monthBounds.startUtc,
    monthBounds.endUtc
  );

  return {
    day: daySummary,
    week: weekSummary,
    month: monthSummary,
  };
}

/**
 * Executes rollups for all users in the system (used by cron job)
 */
export async function runNightlyRollupsForAllUsers(): Promise<{
  usersProcessed: number;
  summariesGenerated: number;
}> {
  const supabase = await createClient();

  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id, timezone, week_start_day");

  if (error || !profiles) {
    throw new Error(`Failed to fetch profiles: ${error?.message}`);
  }

  const profilesList = (profiles || []) as Array<{
    id: string;
    timezone?: string | null;
    week_start_day?: number | null;
  }>;

  let totalSummaries = 0;

  for (const userProfile of profilesList) {
    const tz = userProfile.timezone || "UTC";
    const today = getTodayDateInTimezone(tz);

    try {
      await recomputeAllRollupsForDate(userProfile.id, today);
      totalSummaries += 3;
    } catch (userErr) {
      console.error(`Rollup error for user ${userProfile.id}:`, userErr);
    }
  }

  return {
    usersProcessed: profiles.length,
    summariesGenerated: totalSummaries,
  };
}
