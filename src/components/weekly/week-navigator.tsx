"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/lib/utils/dates";
import { subWeeks, addWeeks, parseISO, format } from "date-fns";

interface WeekNavigatorProps {
  currentDate: string; // YYYY-MM-DD
  todayDate: string; // YYYY-MM-DD
  periodStart: string; // YYYY-MM-DD
  periodEnd: string; // YYYY-MM-DD
  onDateChange: (newDate: string) => void;
}

export function WeekNavigator({
  currentDate,
  todayDate,
  periodStart,
  periodEnd,
  onDateChange,
}: WeekNavigatorProps) {
  function handlePrev() {
    const prev = subWeeks(parseISO(currentDate), 1);
    onDateChange(format(prev, "yyyy-MM-dd"));
  }

  function handleNext() {
    const next = addWeeks(parseISO(currentDate), 1);
    onDateChange(format(next, "yyyy-MM-dd"));
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={handlePrev}
          aria-label="Previous week"
          className="h-9 w-9 shrink-0"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={handleNext}
          aria-label="Next week"
          className="h-9 w-9 shrink-0"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>

        <div className="pl-1">
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground truncate">
            {formatShortDate(periodStart)} &ndash; {formatShortDate(periodEnd)}, {periodStart.substring(0, 4)}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onDateChange(todayDate)}
          className="text-xs h-8"
        >
          Jump to This Week
        </Button>
      </div>
    </div>
  );
}
