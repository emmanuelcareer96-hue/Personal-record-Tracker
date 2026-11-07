import { CheckSquare, Flame, Clock, DollarSign, Smile, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { PeriodSummaryMetrics } from "@/lib/rollups/aggregator";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface WeeklyKpiCardsProps {
  metrics: PeriodSummaryMetrics;
  prevMetrics?: PeriodSummaryMetrics | null;
  currency?: string;
}

export function WeeklyKpiCards({
  metrics,
  prevMetrics,
  currency = "$",
}: WeeklyKpiCardsProps) {
  // Tasks
  const taskPercent =
    metrics.tasks.total > 0
      ? Math.round((metrics.tasks.completed / metrics.tasks.total) * 100)
      : 0;

  const prevTaskPercent =
    prevMetrics && prevMetrics.tasks.total > 0
      ? Math.round((prevMetrics.tasks.completed / prevMetrics.tasks.total) * 100)
      : null;

  const taskDiff =
    prevTaskPercent !== null ? taskPercent - prevTaskPercent : null;

  // Habits
  const habitRate = Math.round(metrics.habits.completion_rate * 100);
  const prevHabitRate =
    prevMetrics ? Math.round(prevMetrics.habits.completion_rate * 100) : null;
  const habitDiff = prevHabitRate !== null ? habitRate - prevHabitRate : null;

  // Time
  const timeDiff =
    prevMetrics !== null && prevMetrics !== undefined
      ? Math.round((metrics.time.total_hours - prevMetrics.time.total_hours) * 10) / 10
      : null;

  // Money
  const isPositiveNet = metrics.money.net >= 0;
  const moneyDiff =
    prevMetrics !== null && prevMetrics !== undefined
      ? Math.round((metrics.money.net - prevMetrics.money.net) * 100) / 100
      : null;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {/* 1. Tasks Card */}
      <div className="rounded-lg border border-border bg-card p-4 shadow-sm text-left">
        <div className="flex items-center justify-between text-muted-foreground mb-1">
          <span className="text-xs font-medium">Tasks Completed</span>
          <CheckSquare className="h-4 w-4" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight text-foreground">
            {metrics.tasks.completed}/{metrics.tasks.total}
          </span>
          <span className="text-xs text-muted-foreground font-mono">
            {taskPercent}%
          </span>
        </div>
        {taskDiff !== null && (
          <div className="flex items-center gap-1 text-[11px] mt-2 font-medium">
            {taskDiff >= 0 ? (
              <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center">
                <ArrowUpRight className="h-3 w-3" /> +{taskDiff}% WoW
              </span>
            ) : (
              <span className="text-destructive inline-flex items-center">
                <ArrowDownRight className="h-3 w-3" /> {taskDiff}% WoW
              </span>
            )}
          </div>
        )}
      </div>

      {/* 2. Habits Card */}
      <div className="rounded-lg border border-border bg-card p-4 shadow-sm text-left">
        <div className="flex items-center justify-between text-muted-foreground mb-1">
          <span className="text-xs font-medium">Habit Completion</span>
          <Flame className="h-4 w-4 text-amber-500" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight text-foreground">
            {metrics.habits.completed_count}
          </span>
          <span className="text-xs text-muted-foreground">completed</span>
        </div>
        {habitDiff !== null && (
          <div className="flex items-center gap-1 text-[11px] mt-2 font-medium">
            {habitDiff >= 0 ? (
              <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center">
                <ArrowUpRight className="h-3 w-3" /> +{habitDiff}% WoW
              </span>
            ) : (
              <span className="text-destructive inline-flex items-center">
                <ArrowDownRight className="h-3 w-3" /> {habitDiff}% WoW
              </span>
            )}
          </div>
        )}
      </div>

      {/* 3. Focus Time Card */}
      <div className="rounded-lg border border-border bg-card p-4 shadow-sm text-left">
        <div className="flex items-center justify-between text-muted-foreground mb-1">
          <span className="text-xs font-medium">Focus Hours</span>
          <Clock className="h-4 w-4 text-blue-500" />
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tracking-tight text-foreground">
            {metrics.time.total_hours}
          </span>
          <span className="text-xs text-muted-foreground">hrs</span>
        </div>
        {timeDiff !== null && (
          <div className="flex items-center gap-1 text-[11px] mt-2 font-medium">
            {timeDiff >= 0 ? (
              <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center">
                <ArrowUpRight className="h-3 w-3" /> +{timeDiff}h WoW
              </span>
            ) : (
              <span className="text-destructive inline-flex items-center">
                <ArrowDownRight className="h-3 w-3" /> {timeDiff}h WoW
              </span>
            )}
          </div>
        )}
      </div>

      {/* 4. Net Cashflow Card */}
      <div className="rounded-lg border border-border bg-card p-4 shadow-sm text-left">
        <div className="flex items-center justify-between text-muted-foreground mb-1">
          <span className="text-xs font-medium">Net Cashflow</span>
          <DollarSign className="h-4 w-4 text-emerald-500" />
        </div>
        <div className="flex items-baseline gap-1">
          <span
            className={twMerge(
              clsx(
                "text-2xl font-bold tracking-tight",
                isPositiveNet ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
              )
            )}
          >
            {isPositiveNet ? "+" : ""}
            {currency}
            {Math.abs(metrics.money.net).toFixed(2)}
          </span>
        </div>
        {moneyDiff !== null && (
          <div className="flex items-center gap-1 text-[11px] mt-2 font-medium">
            {moneyDiff >= 0 ? (
              <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center">
                <ArrowUpRight className="h-3 w-3" /> +{currency}{moneyDiff.toFixed(0)} WoW
              </span>
            ) : (
              <span className="text-destructive inline-flex items-center">
                <ArrowDownRight className="h-3 w-3" /> -{currency}{Math.abs(moneyDiff).toFixed(0)} WoW
              </span>
            )}
          </div>
        )}
      </div>

      {/* 5. Mood Rating Card */}
      <div className="col-span-2 lg:col-span-1 rounded-lg border border-border bg-card p-4 shadow-sm text-left">
        <div className="flex items-center justify-between text-muted-foreground mb-1">
          <span className="text-xs font-medium">Average Mood</span>
          <Smile className="h-4 w-4 text-purple-500" />
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tracking-tight text-foreground">
            {metrics.journal.average_mood !== null
              ? `${metrics.journal.average_mood} / 5`
              : "—"}
          </span>
        </div>
        <p className="text-[11px] text-muted-foreground mt-2">
          {metrics.journal.count} reflection{metrics.journal.count === 1 ? "" : "s"}
        </p>
      </div>
    </div>
  );
}
