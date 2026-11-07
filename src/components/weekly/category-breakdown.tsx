import { PeriodSummaryMetrics } from "@/lib/rollups/aggregator";

interface CategoryBreakdownProps {
  metrics: PeriodSummaryMetrics;
  currency?: string;
}

export function CategoryBreakdown({
  metrics,
  currency = "$",
}: CategoryBreakdownProps) {
  const timeEntries = Object.entries(metrics.time.by_category).sort(
    ([, a], [, b]) => b - a
  );

  const moneyEntries = Object.entries(metrics.money.by_category).sort(
    ([, a], [, b]) => b - a
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* 1. Time by Category */}
      <div className="rounded-lg border border-border bg-card p-4 shadow-sm text-left">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Focus Time by Category
        </h4>
        {timeEntries.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-6 text-center">
            No focus time logged this week.
          </p>
        ) : (
          <div className="space-y-3">
            {timeEntries.map(([catName, mins]) => {
              const hours = Math.round((mins / 60) * 10) / 10;
              const percent =
                metrics.time.total_minutes > 0
                  ? Math.round((mins / metrics.time.total_minutes) * 100)
                  : 0;

              return (
                <div key={catName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{catName}</span>
                    <span className="text-muted-foreground font-mono">
                      {hours}h ({percent}%)
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-blue-500 h-1.5 rounded-full"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Expenses by Category */}
      <div className="rounded-lg border border-border bg-card p-4 shadow-sm text-left">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Expenses by Category
        </h4>
        {moneyEntries.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-6 text-center">
            No expenses logged this week.
          </p>
        ) : (
          <div className="space-y-3">
            {moneyEntries.map(([catName, amount]) => {
              const percent =
                metrics.money.expense > 0
                  ? Math.round((amount / metrics.money.expense) * 100)
                  : 0;

              return (
                <div key={catName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{catName}</span>
                    <span className="text-muted-foreground font-mono">
                      {currency}
                      {amount.toFixed(2)} ({percent}%)
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-amber-500 h-1.5 rounded-full"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
