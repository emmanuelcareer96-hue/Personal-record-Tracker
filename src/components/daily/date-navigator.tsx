"use client";

import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import { formatDisplayDate, addDays, subDays } from "@/lib/utils/dates";
import { parseISO, format } from "date-fns";
import { Button } from "@/components/ui/button";

interface DateNavigatorProps {
  currentDate: string; // YYYY-MM-DD
  todayDate: string; // YYYY-MM-DD
  onDateChange: (newDate: string) => void;
}

export function DateNavigator({
  currentDate,
  todayDate,
  onDateChange,
}: DateNavigatorProps) {
  const isToday = currentDate === todayDate;

  function handlePrev() {
    const prev = subDays(parseISO(currentDate), 1);
    onDateChange(format(prev, "yyyy-MM-dd"));
  }

  function handleNext() {
    const next = addDays(parseISO(currentDate), 1);
    onDateChange(format(next, "yyyy-MM-dd"));
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
      <div className="flex items-center gap-1.5 sm:gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={handlePrev}
          aria-label="Previous day"
          className="h-9 w-9 shrink-0"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={handleNext}
          aria-label="Next day"
          className="h-9 w-9 shrink-0"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>

        <div className="flex items-center gap-2 pl-1">
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground truncate">
            {formatDisplayDate(currentDate)}
          </h2>
          {isToday && (
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
              Today
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {!isToday && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onDateChange(todayDate)}
            className="text-xs h-8"
          >
            Jump to Today
          </Button>
        )}

        <div className="relative inline-flex items-center">
          <input
            type="date"
            value={currentDate}
            onChange={(e) => {
              if (e.target.value) onDateChange(e.target.value);
            }}
            aria-label="Select custom date"
            className="h-8 rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
