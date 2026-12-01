import { createServiceClient } from "@/lib/supabase/service";
import { DEFAULT_PLAN_TIMEZONE } from "./dates";

export interface DailyHeatmapCell {
  date: string;
  completed: number;
  total: number;
  ratePercent: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface TimeOfDayStats {
  bucket: "Morning (05:00-12:00)" | "Afternoon (12:00-17:00)" | "Night (19:00+)";
  completed: number;
  total: number;
  completionRate: number;
}

export interface InsightsSummary {
  totalDaysTracked: number;
  currentStreakDays: number;
  longestStreakDays: number;
  overallCompletionRate: number;
  heatmap: DailyHeatmapCell[];
  timeOfDay: TimeOfDayStats[];
}

/**
 * Pure helper: computes daily heatmap cells & streak records from occurrence rows.
 * A day counts toward the streak when completion rate >= 70%.
 */
export function computeInsightsFromOccurrences(
  occurrences: Array<{ date: string; start_at: string; status: string }>,
  timezone: string = DEFAULT_PLAN_TIMEZONE
): InsightsSummary {
  const byDate = new Map<string, { completed: number; total: number }>();

  const buckets: Record<
    TimeOfDayStats["bucket"],
    { completed: number; total: number }
  > = {
    "Morning (05:00-12:00)": { completed: 0, total: 0 },
    "Afternoon (12:00-17:00)": { completed: 0, total: 0 },
    "Night (19:00+)": { completed: 0, total: 0 },
  };

  let totalDone = 0;
  let totalAll = 0;

  for (const occ of occurrences) {
    totalAll++;
    const isDone = occ.status === "done";
    if (isDone) totalDone++;

    const entry = byDate.get(occ.date) || { completed: 0, total: 0 };
    entry.total++;
    if (isDone) entry.completed++;
    byDate.set(occ.date, entry);

    // Local hour in user's timezone
    const hourStr = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      hour12: false,
    }).format(new Date(occ.start_at));
    const hour = parseInt(hourStr, 10);

    let bucketKey: TimeOfDayStats["bucket"] = "Night (19:00+)";
    if (hour < 12) bucketKey = "Morning (05:00-12:00)";
    else if (hour < 17) bucketKey = "Afternoon (12:00-17:00)";

    buckets[bucketKey].total++;
    if (isDone) buckets[bucketKey].completed++;
  }

  const sortedDates = Array.from(byDate.keys()).sort();
  const heatmap: DailyHeatmapCell[] = [];

  let longestStreak = 0;
  let runningStreak = 0;

  for (const date of sortedDates) {
    const { completed, total } = byDate.get(date)!;
    const ratePercent = total > 0 ? Math.round((completed / total) * 100) : 0;

    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (ratePercent >= 90) level = 4;
    else if (ratePercent >= 70) level = 3;
    else if (ratePercent >= 40) level = 2;
    else if (completed > 0) level = 1;

    heatmap.push({ date, completed, total, ratePercent, level });

    if (ratePercent >= 70) {
      runningStreak++;
      if (runningStreak > longestStreak) longestStreak = runningStreak;
    } else {
      runningStreak = 0;
    }
  }

  const timeOfDay: TimeOfDayStats[] = (
    Object.keys(buckets) as Array<TimeOfDayStats["bucket"]>
  ).map((bucket) => {
    const b = buckets[bucket];
    return {
      bucket,
      completed: b.completed,
      total: b.total,
      completionRate: b.total > 0 ? Math.round((b.completed / b.total) * 100) : 0,
    };
  });

  return {
    totalDaysTracked: sortedDates.length,
    currentStreakDays: runningStreak,
    longestStreakDays: longestStreak,
    overallCompletionRate: totalAll > 0 ? Math.round((totalDone / totalAll) * 100) : 0,
    heatmap,
    timeOfDay,
  };
}

/**
 * Fetches user's occurrences and computes full productivity insights.
 */
export async function getUserInsights(userId: string): Promise<InsightsSummary> {
  const supabase = createServiceClient() as any;

  const { data: occs } = await supabase
    .from("occurrences")
    .select("date, start_at, status")
    .eq("user_id", userId)
    .order("date", { ascending: true });

  return computeInsightsFromOccurrences(occs || []);
}
