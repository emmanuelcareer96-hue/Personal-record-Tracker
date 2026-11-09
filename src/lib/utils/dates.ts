import { format, parseISO, addDays, subDays } from "date-fns";
import { toZonedTime, fromZonedTime } from "date-fns-tz";

/**
 * Returns today's date formatted as YYYY-MM-DD in the specified timezone
 */
export function getTodayDateInTimezone(timezone: string = "UTC"): string {
  try {
    const zonedNow = toZonedTime(new Date(), timezone);
    return format(zonedNow, "yyyy-MM-dd");
  } catch {
    return format(new Date(), "yyyy-MM-dd");
  }
}

/**
 * Computes the UTC start and end timestamps for a given date in a specific timezone
 */
export function getUtcBoundsForLocalDate(
  localDateStr: string,
  timezone: string = "UTC"
): { startUtc: string; endUtc: string } {
  try {
    // start of day in local tz: YYYY-MM-DD 00:00:00
    const startLocal = parseISO(`${localDateStr}T00:00:00`);
    const startUtc = fromZonedTime(startLocal, timezone);

    // end of day: start of next day
    const nextDay = addDays(parseISO(localDateStr), 1);
    const endLocal = parseISO(`${format(nextDay, "yyyy-MM-dd")}T00:00:00`);
    const endUtc = fromZonedTime(endLocal, timezone);

    return {
      startUtc: startUtc.toISOString(),
      endUtc: endUtc.toISOString(),
    };
  } catch {
    return {
      startUtc: `${localDateStr}T00:00:00.000Z`,
      endUtc: `${localDateStr}T23:59:59.999Z`,
    };
  }
}

/**
 * Pretty formats a date string for display (e.g. "Friday, November 6, 2026")
 */
export function formatDisplayDate(dateStr: string): string {
  try {
    const parsed = parseISO(dateStr);
    return format(parsed, "EEEE, MMMM d, yyyy");
  } catch {
    return dateStr;
  }
}

export function calculateDaysRemaining(trialEndsAt?: string | null): number {
  if (!trialEndsAt) return 14;
  try {
    const end = new Date(trialEndsAt).getTime();
    return Math.max(0, Math.ceil((end - Date.now()) / (1000 * 60 * 60 * 24)));
  } catch {
    return 14;
  }
}

/**
 * Formats a short date (e.g. "Nov 6")
 */
export function formatShortDate(dateStr: string): string {
  try {
    const parsed = parseISO(dateStr);
    return format(parsed, "MMM d");
  } catch {
    return dateStr;
  }
}

/**
 * Extracts YYYY-MM-DD for an ISO string formatted in the given timezone
 */
export function getLocalDateStr(isoString: string, timezone: string = "UTC"): string {
  try {
    return format(toZonedTime(parseISO(isoString), timezone), "yyyy-MM-dd");
  } catch {
    return isoString.substring(0, 10);
  }
}

export { addDays, subDays };
