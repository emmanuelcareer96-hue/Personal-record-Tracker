"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { MonthNavigator } from "./month-navigator";
import { MonthlyKpiCards } from "./monthly-kpi-cards";
import { CalendarHeatmap } from "./calendar-heatmap";
import { CategoryBreakdown } from "@/components/weekly/category-breakdown";
import { PeriodSummaryMetrics } from "@/lib/rollups/aggregator";
import { getTodayDateInTimezone } from "@/lib/utils/dates";
import { useToast } from "@/components/ui/toast";

interface MonthlyViewProps {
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

export function MonthlyView({
  initialDate,
  userTimezone = "UTC",
  currency = "$",
}: MonthlyViewProps) {
  const { addToast } = useToast();
  const todayDate = React.useMemo(() => getTodayDateInTimezone(userTimezone), [userTimezone]);
  const [currentDate, setCurrentDate] = React.useState<string>(initialDate || todayDate);

  const [isLoading, setIsLoading] = React.useState(true);
  const [metrics, setMetrics] = React.useState<PeriodSummaryMetrics>(defaultMetrics);
  const [prevMetrics, setPrevMetrics] = React.useState<PeriodSummaryMetrics | null>(null);
  const [heatmapData, setHeatmapData] = React.useState<{ [date: string]: any }>({});
  const monthCacheRef = React.useRef<Map<string, { summary?: { metrics: PeriodSummaryMetrics }; prevSummary?: { metrics: PeriodSummaryMetrics }; heatmap?: { [date: string]: any } }>>(new Map());

  const fetchMonthData = React.useCallback(
    async (dateStr: string, forceFresh = false) => {
      const cached = monthCacheRef.current.get(dateStr);
      if (cached && !forceFresh) {
        setMetrics(cached.summary?.metrics || defaultMetrics);
        setPrevMetrics(cached.prevSummary?.metrics || null);
        setHeatmapData(cached.heatmap || {});
        setIsLoading(false);
      } else {
        setIsLoading(true);
      }

      try {
        const res = await fetch(`/api/rollups?period_type=month&date=${dateStr}`);
        if (!res.ok) {
          throw new Error("Failed to load monthly rollup");
        }
        const data = await res.json();
        monthCacheRef.current.set(dateStr, data);
        setMetrics(data.summary?.metrics || defaultMetrics);
        setPrevMetrics(data.prevSummary?.metrics || null);
        setHeatmapData(data.heatmap || {});
      } catch (err: any) {
        addToast({
          type: "error",
          title: "Failed to load monthly rollup",
          message: err.message,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [addToast]
  );

  React.useEffect(() => {
    fetchMonthData(currentDate);
  }, [currentDate, fetchMonthData]);

  return (
    <div className="space-y-6">
      {/* 1. Month Navigator */}
      <MonthNavigator
        currentDate={currentDate}
        todayDate={todayDate}
        onDateChange={setCurrentDate}
      />

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <p className="text-xs">Computing monthly rollup and activity heatmap...</p>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* 2. Monthly KPI Cards with MoM comparisons */}
          <MonthlyKpiCards
            metrics={metrics}
            prevMetrics={prevMetrics}
            currency={currency}
          />

          {/* 3. Calendar Activity Heatmap */}
          <CalendarHeatmap
            heatmapData={heatmapData}
            todayDate={todayDate}
          />

          {/* 4. Month Category Breakdown */}
          <CategoryBreakdown metrics={metrics} currency={currency} />
        </div>
      )}
    </div>
  );
}
