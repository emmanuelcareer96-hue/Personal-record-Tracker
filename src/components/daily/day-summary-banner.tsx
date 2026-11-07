import { CheckSquare, Flame, Clock, DollarSign, Smile } from "lucide-react";
import { DayMetrics } from "@/types/records";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface DaySummaryBannerProps {
  metrics: DayMetrics;
  currency?: string;
}

export function DaySummaryBanner({ metrics, currency = "$" }: DaySummaryBannerProps) {
  const taskPercent =
    metrics.tasks.total > 0
      ? Math.round((metrics.tasks.completed / metrics.tasks.total) * 100)
      : 0;

  const isPositiveNet = metrics.money.net >= 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {/* 1. Tasks Summary */}
      <div className="rounded-lg border border-border bg-card p-3.5 shadow-sm text-left">
        <div className="flex items-center justify-between text-muted-foreground mb-1.5">
          <span className="text-xs font-medium">Tasks</span>
          <CheckSquare className="h-4 w-4" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-bold tracking-tight text-foreground">
            {metrics.tasks.completed}/{metrics.tasks.total}
          </span>
          <span className="text-[11px] text-muted-foreground font-mono">
            {taskPercent}%
          </span>
        </div>
        <div className="w-full bg-muted rounded-full h-1.5 mt-2 overflow-hidden">
          <div
            className="bg-foreground h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${taskPercent}%` }}
          />
        </div>
      </div>

      {/* 2. Habits Summary */}
      <div className="rounded-lg border border-border bg-card p-3.5 shadow-sm text-left">
        <div className="flex items-center justify-between text-muted-foreground mb-1.5">
          <span className="text-xs font-medium">Habits</span>
          <Flame className="h-4 w-4 text-amber-500" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-bold tracking-tight text-foreground">
            {metrics.habits.completed_count}
          </span>
          <span className="text-[11px] text-muted-foreground">completed</span>
        </div>
        <p className="text-[11px] text-muted-foreground mt-2 truncate">
          {metrics.habits.total_logged} total logged
        </p>
      </div>

      {/* 3. Time Summary */}
      <div className="rounded-lg border border-border bg-card p-3.5 shadow-sm text-left">
        <div className="flex items-center justify-between text-muted-foreground mb-1.5">
          <span className="text-xs font-medium">Focus Time</span>
          <Clock className="h-4 w-4 text-blue-500" />
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-xl font-bold tracking-tight text-foreground">
            {metrics.time.total_hours}
          </span>
          <span className="text-xs text-muted-foreground">hrs</span>
        </div>
        <p className="text-[11px] text-muted-foreground mt-2 truncate">
          {metrics.time.total_minutes} mins total
        </p>
      </div>

      {/* 4. Money / Net Summary */}
      <div className="rounded-lg border border-border bg-card p-3.5 shadow-sm text-left">
        <div className="flex items-center justify-between text-muted-foreground mb-1.5">
          <span className="text-xs font-medium">Net Cashflow</span>
          <DollarSign className="h-4 w-4 text-emerald-500" />
        </div>
        <div className="flex items-baseline gap-1">
          <span
            className={twMerge(
              clsx(
                "text-xl font-bold tracking-tight",
                isPositiveNet ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
              )
            )}
          >
            {isPositiveNet ? "+" : ""}
            {currency}
            {Math.abs(metrics.money.net).toFixed(2)}
          </span>
        </div>
        <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-2">
          <span>+{currency}{metrics.money.income.toFixed(0)}</span>
          <span>-{currency}{metrics.money.expense.toFixed(0)}</span>
        </div>
      </div>

      {/* 5. Mood / Journal Summary */}
      <div className="col-span-2 lg:col-span-1 rounded-lg border border-border bg-card p-3.5 shadow-sm text-left">
        <div className="flex items-center justify-between text-muted-foreground mb-1.5">
          <span className="text-xs font-medium">Journal & Mood</span>
          <Smile className="h-4 w-4 text-purple-500" />
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-xl font-bold tracking-tight text-foreground">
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
