"use client";

import Link from "next/link";
import { parseISO, getDay, getDate } from "date-fns";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface CalendarHeatmapProps {
  heatmapData: {
    [dateStr: string]: {
      records_count: number;
      intensity: number; // 0..4
      average_mood: number | null;
    };
  };
  todayDate: string;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function CalendarHeatmap({ heatmapData, todayDate }: CalendarHeatmapProps) {
  const dates = Object.keys(heatmapData).sort();
  if (dates.length === 0) return null;

  // Determine day of week for the 1st of month (0 = Sun, 1 = Mon ... 6 = Sat)
  const firstDate = parseISO(dates[0]);
  const firstDow = getDay(firstDate);
  // Convert to Monday start: 1 (Mon) -> 0, 0 (Sun) -> 6
  const blankDaysCount = (firstDow + 6) % 7;

  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-5 shadow-sm text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-foreground">
            Activity Heatmap
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Consistency and record frequency across the calendar month. Click any date to view day records.
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground self-start sm:self-auto">
          <span>Less</span>
          <span className="h-3 w-3 rounded-sm bg-muted/60 border border-border/50" />
          <span className="h-3 w-3 rounded-sm bg-emerald-500/20" />
          <span className="h-3 w-3 rounded-sm bg-emerald-500/40" />
          <span className="h-3 w-3 rounded-sm bg-emerald-500/70" />
          <span className="h-3 w-3 rounded-sm bg-emerald-500 text-white" />
          <span>More</span>
        </div>
      </div>

      {/* Weekday Column Headers */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-2 text-center text-xs font-medium text-muted-foreground">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Heatmap Grid */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {/* Leading empty cells before the 1st */}
        {Array.from({ length: blankDaysCount }).map((_, i) => (
          <div
            key={`blank-${i}`}
            className="h-10 sm:h-12 rounded-md bg-muted/10 border border-transparent"
          />
        ))}

        {/* Days of month */}
        {dates.map((dateStr) => {
          const item = heatmapData[dateStr];
          const dayNum = getDate(parseISO(dateStr));
          const isToday = dateStr === todayDate;

          const intensityStyles = [
            "bg-muted/30 text-muted-foreground hover:bg-muted/60", // 0
            "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 hover:bg-emerald-500/25", // 1
            "bg-emerald-500/35 text-emerald-800 dark:text-emerald-200 border-emerald-500/30 hover:bg-emerald-500/45", // 2
            "bg-emerald-500/65 text-emerald-950 dark:text-emerald-100 border-emerald-500/50 hover:bg-emerald-500/75", // 3
            "bg-emerald-500 text-white font-bold hover:bg-emerald-600", // 4
          ];

          return (
            <Link
              key={dateStr}
              href={`/today?date=${dateStr}`}
              title={`${dateStr}: ${item.records_count} records logged${item.average_mood ? `, mood: ${item.average_mood}/5` : ""}`}
              className={twMerge(
                clsx(
                  "relative flex flex-col justify-between p-1.5 sm:p-2 h-10 sm:h-12 rounded-md border text-left transition-all active:scale-95 group",
                  intensityStyles[item.intensity],
                  isToday && "ring-2 ring-foreground ring-offset-1 font-bold"
                )
              )}
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-xs font-semibold">{dayNum}</span>
                {item.average_mood && (
                  <span className="text-[10px] hidden sm:inline opacity-80">
                    ★{item.average_mood}
                  </span>
                )}
              </div>

              {item.records_count > 0 && (
                <span className="text-[10px] hidden sm:inline opacity-80 truncate">
                  {item.records_count} log{item.records_count === 1 ? "" : "s"}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
