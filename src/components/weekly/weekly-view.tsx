"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { WeekNavigator } from "./week-navigator";
import { WeeklyKpiCards } from "./weekly-kpi-cards";
import { CategoryBreakdown } from "./category-breakdown";
import { PeriodSummaryMetrics } from "@/lib/rollups/aggregator";
import { getTodayDateInTimezone } from "@/lib/utils/dates";
import { useToast } from "@/components/ui/toast";

interface WeeklyViewProps {
  initialDate?: string;
  userTimezone?: string;
  currency?: string;
}

const defaultMetrics: PeriodSummaryMetrics = {
  records_count: 0,
  tasks: { total: 0, completed: 0, doing: 0, todo: 0, completion_rate: 0, by_priority: { high: 0, medium: 0, low: 0 } },
  habits: { total_logged: 0, completed_count: 0, completion_rate: 0 },
  time: { total_minutes: 0, total_hours: 0, by_category: {} },
  money: { income: 0, expense: 0, net: 0, by_category: {} },
  journal: { count: 0, average_mood: null },
};

export function WeeklyView({
  initialDate,
  userTimezone = "UTC",
  currency = "$",
}: WeeklyViewProps) {
  const { addToast } = useToast();
  const todayDate = React.useMemo(() => getTodayDateInTimezone(userTimezone), [userTimezone]);
  const [currentDate, setCurrentDate] = React.useState<string>(initialDate || todayDate);

  const [isLoading, setIsLoading] = React.useState(true);
  const [periodStart, setPeriodStart] = React.useState<string>(currentDate);
  const [periodEnd, setPeriodEnd] = React.useState<string>(currentDate);
  const [metrics, setMetrics] = React.useState<PeriodSummaryMetrics>(defaultMetrics);
  const [prevMetrics, setPrevMetrics] = React.useState<PeriodSummaryMetrics | null>(null);
  const weekCacheRef = React.useRef<Map<string, { bounds: { periodStart: string; periodEnd: string }; summary?: { metrics: PeriodSummaryMetrics }; prevSummary?: { metrics: PeriodSummaryMetrics } }>>(new Map());

  const fetchWeekData = React.useCallback(
    async (dateStr: string, forceFresh = false) => {
      const cached = weekCacheRef.current.get(dateStr);
      if (cached && !forceFresh) {
        setPeriodStart(cached.bounds.periodStart);
        setPeriodEnd(cached.bounds.periodEnd);
        setMetrics(cached.summary?.metrics || defaultMetrics);
        setPrevMetrics(cached.prevSummary?.metrics || null);
        setIsLoading(false);
      } else {
        setIsLoading(true);
      }

      try {
        const res = await fetch(`/api/rollups?period_type=week&date=${dateStr}`);
        if (!res.ok) {
          throw new Error("Failed to load weekly rollup");
        }
        const data = await res.json();
        weekCacheRef.current.set(dateStr, data);
        setPeriodStart(data.bounds.periodStart);
        setPeriodEnd(data.bounds.periodEnd);
        setMetrics(data.summary?.metrics || defaultMetrics);
        setPrevMetrics(data.prevSummary?.metrics || null);
      } catch (err: any) {
        addToast({
          type: "error",
          title: "Failed to load weekly rollup",
          message: err.message,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [addToast]
  );

  React.useEffect(() => {
    fetchWeekData(currentDate);
  }, [currentDate, fetchWeekData]);

  return (
    <div className="space-y-6">
      {/* 1. Week Navigator */}
      <WeekNavigator
        currentDate={currentDate}
        todayDate={todayDate}
        periodStart={periodStart}
        periodEnd={periodEnd}
        onDateChange={setCurrentDate}
      />

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <p className="text-xs">Computing weekly rollup...</p>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* 2. KPI Cards */}
          <WeeklyKpiCards
            metrics={metrics}
            prevMetrics={prevMetrics}
            currency={currency}
          />

          {/* 3. Category Breakdown */}
          <CategoryBreakdown metrics={metrics} currency={currency} />

          {/* 4. Task Priority Breakdown */}
          {metrics.tasks.total > 0 && (
            <div className="rounded-lg border border-border bg-card p-4 shadow-sm text-left">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Tasks by Priority
              </h4>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded border border-destructive/20 bg-destructive/5 p-3">
                  <div className="text-xl font-bold text-destructive">
                    {metrics.tasks.by_priority.high}
                  </div>
                  <div className="text-[11px] font-medium text-destructive mt-0.5">
                    High Priority
                  </div>
                </div>
                <div className="rounded border border-amber-500/20 bg-amber-500/5 p-3">
                  <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
                    {metrics.tasks.by_priority.medium}
                  </div>
                  <div className="text-[11px] font-medium text-amber-600 dark:text-amber-400 mt-0.5">
                    Medium Priority
                  </div>
                </div>
                <div className="rounded border border-border bg-muted/40 p-3">
                  <div className="text-xl font-bold text-foreground">
                    {metrics.tasks.by_priority.low}
                  </div>
                  <div className="text-[11px] font-medium text-muted-foreground mt-0.5">
                    Low Priority
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
