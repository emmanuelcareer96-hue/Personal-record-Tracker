import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserProfile } from "@/lib/services/records";
import { getWeekBounds, getMonthBounds, getMonthDaysArray } from "@/lib/rollups/periods";
import { computeAndStoreRollup } from "@/lib/rollups/engine";
import { buildDailyHeatmapBreakdown } from "@/lib/rollups/aggregator";
import { getTodayDateInTimezone } from "@/lib/utils/dates";
import { subWeeks, subMonths, parseISO, format } from "date-fns";
import { EnrichedRecord, PeriodType, Summary } from "@/types/records";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await getUserProfile(user.id);
  const timezone = profile.timezone || "UTC";
  const weekStartDay = profile.week_start_day ?? 1;

  const { searchParams } = new URL(request.url);
  const periodType = (searchParams.get("period_type") || "week") as PeriodType;
  const dateStr = searchParams.get("date") || getTodayDateInTimezone(timezone);
  const forceRecompute = searchParams.get("recompute") === "true";

  try {
    if (periodType === "week") {
      // Current week bounds
      const bounds = getWeekBounds(dateStr, weekStartDay, timezone);

      // Previous week bounds for WoW comparison
      const prevWeekDate = format(subWeeks(parseISO(dateStr), 1), "yyyy-MM-dd");
      const prevBounds = getWeekBounds(prevWeekDate, weekStartDay, timezone);

      // Compute or retrieve current summary
      const summary = await getOrComputeSummary(
        user.id,
        "week",
        bounds.periodStart,
        bounds.periodEnd,
        bounds.startUtc,
        bounds.endUtc,
        forceRecompute
      );

      // Compute or retrieve previous summary
      const prevSummary = await getOrComputeSummary(
        user.id,
        "week",
        prevBounds.periodStart,
        prevBounds.periodEnd,
        prevBounds.startUtc,
        prevBounds.endUtc,
        forceRecompute
      );

      return NextResponse.json({
        periodType: "week",
        bounds,
        summary,
        prevSummary,
      });
    } else if (periodType === "month") {
      // Current month bounds
      const bounds = getMonthBounds(dateStr, timezone);

      // Previous month bounds for MoM comparison
      const prevMonthDate = format(subMonths(parseISO(dateStr), 1), "yyyy-MM-dd");
      const prevBounds = getMonthBounds(prevMonthDate, timezone);

      const summary = await getOrComputeSummary(
        user.id,
        "month",
        bounds.periodStart,
        bounds.periodEnd,
        bounds.startUtc,
        bounds.endUtc,
        forceRecompute
      );

      const prevSummary = await getOrComputeSummary(
        user.id,
        "month",
        prevBounds.periodStart,
        prevBounds.periodEnd,
        prevBounds.startUtc,
        prevBounds.endUtc,
        forceRecompute
      );

      // Query all records in this month to build daily heatmap
      const { data: monthRecords } = await supabase
        .from("records")
        .select(`
          *,
          category:categories(name, color)
        `)
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .gte("occurred_at", bounds.startUtc)
        .lt("occurred_at", bounds.endUtc);

      const parsedDate = parseISO(dateStr);
      const daysInMonth = getMonthDaysArray(
        parsedDate.getFullYear(),
        parsedDate.getMonth() + 1
      );

      const heatmap = buildDailyHeatmapBreakdown(
        (monthRecords || []) as unknown as EnrichedRecord[],
        daysInMonth,
        timezone
      );

      return NextResponse.json({
        periodType: "month",
        bounds,
        summary,
        prevSummary,
        heatmap,
      });
    }

    return NextResponse.json({ error: "Invalid period_type" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function getOrComputeSummary(
  userId: string,
  periodType: PeriodType,
  periodStart: string,
  periodEnd: string,
  startUtc: string,
  endUtc: string,
  forceRecompute: boolean = false
): Promise<Summary> {
  const supabase = await createClient();

  if (!forceRecompute) {
    const { data: existing } = await supabase
      .from("summaries")
      .select("*")
      .eq("user_id", userId)
      .eq("period_type", periodType)
      .eq("period_start", periodStart)
      .single();

    if (existing) {
      return existing as Summary;
    }
  }

  // Not yet cached, compute and store atomically
  return await computeAndStoreRollup(
    userId,
    periodType,
    periodStart,
    periodEnd,
    startUtc,
    endUtc
  );
}
