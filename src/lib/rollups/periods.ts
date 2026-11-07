import {
  parseISO,
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDaysInMonth,
  addDays,
} from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";
import { getUtcBoundsForLocalDate } from "@/lib/utils/dates";

export interface PeriodBounds {
  periodType: "day" | "week" | "month";
  periodStart: string; // YYYY-MM-DD
  periodEnd: string; // YYYY-MM-DD
  startUtc: string; // ISO string
  endUtc: string; // ISO string
}

/**
 * Calculates start and end boundaries for a week in user's timezone.
 * weekStartDay: 1 = Monday, 0 = Sunday
 */
export function getWeekBounds(
  dateStr: string,
  weekStartDay: number = 1,
  timezone: string = "UTC"
): PeriodBounds {
  const localDate = parseISO(dateStr);
  const weekStartsOn = weekStartDay === 0 ? 0 : 1;

  const startDay = startOfWeek(localDate, { weekStartsOn });
  const endDay = endOfWeek(localDate, { weekStartsOn });

  const periodStart = format(startDay, "yyyy-MM-dd");
  const periodEnd = format(endDay, "yyyy-MM-dd");

  const startUtcObj = fromZonedTime(parseISO(`${periodStart}T00:00:00`), timezone);
  // End of week: next day at 00:00:00 in local tz for clean [start, end) interval
  const nextDay = addDays(endDay, 1);
  const endUtcObj = fromZonedTime(parseISO(`${format(nextDay, "yyyy-MM-dd")}T00:00:00`), timezone);

  return {
    periodType: "week",
    periodStart,
    periodEnd,
    startUtc: startUtcObj.toISOString(),
    endUtc: endUtcObj.toISOString(),
  };
}

/**
 * Calculates start and end boundaries for a calendar month in user's timezone.
 */
export function getMonthBounds(
  dateStr: string,
  timezone: string = "UTC"
): PeriodBounds {
  const localDate = parseISO(dateStr);
  const startDay = startOfMonth(localDate);
  const endDay = endOfMonth(localDate);

  const periodStart = format(startDay, "yyyy-MM-dd");
  const periodEnd = format(endDay, "yyyy-MM-dd");

  const startUtcObj = fromZonedTime(parseISO(`${periodStart}T00:00:00`), timezone);
  // End of month: next day at 00:00:00 in local tz for clean [start, end) interval
  const nextDay = addDays(endDay, 1);
  const endUtcObj = fromZonedTime(parseISO(`${format(nextDay, "yyyy-MM-dd")}T00:00:00`), timezone);

  return {
    periodType: "month",
    periodStart,
    periodEnd,
    startUtc: startUtcObj.toISOString(),
    endUtc: endUtcObj.toISOString(),
  };
}

/**
 * Generates an array of all dates (YYYY-MM-DD) in a given calendar month for the heatmap
 */
export function getMonthDaysArray(year: number, month: number): string[] {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month - 1, getDaysInMonth(startDate));

  return eachDayOfInterval({ start: startDate, end: endDate }).map((d) =>
    format(d, "yyyy-MM-dd")
  );
}
