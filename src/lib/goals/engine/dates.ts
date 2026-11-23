/**
 * Date, Time and Timezone utilities for Goals Command Center.
 * Primary plan timezone: Africa/Lagos (UTC+1, no DST).
 */

export const DEFAULT_PLAN_TIMEZONE = "Africa/Lagos";

/**
 * Returns the current date in YYYY-MM-DD string format for a given timezone (defaults to Africa/Lagos).
 */
export function getLocalDateString(date: Date = new Date(), timezone: string = DEFAULT_PLAN_TIMEZONE): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date); // Format "YYYY-MM-DD" in en-CA locale
}

/**
 * Returns current time in HH:mm:ss string for a given timezone.
 */
export function getLocalTimeString(date: Date = new Date(), timezone: string = DEFAULT_PLAN_TIMEZONE): string {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  return formatter.format(date);
}

/**
 * Extracts 1-based month (1..12) from YYYY-MM-DD string.
 */
export function getMonthFromDate(dateStr: string): number {
  const parts = dateStr.split("-").map(Number);
  return parts[1];
}

/**
 * Returns day of week: 0 = Sunday, 1 = Monday, ..., 6 = Saturday for a given YYYY-MM-DD.
 */
export function getDayOfWeekFromDate(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return date.getUTCDay();
}

/**
 * Gets timezone offset string (e.g. "+01:00" or "-05:00") for a specific date and IANA timezone.
 */
export function getTimezoneOffsetString(date: Date, timezone: string = DEFAULT_PLAN_TIMEZONE): string {
  if (timezone === "Africa/Lagos") {
    return "+01:00";
  }
  // Generic computation via Intl.DateTimeFormat
  const utcDate = new Date(date.toLocaleString("en-US", { timeZone: "UTC" }));
  const tzDate = new Date(date.toLocaleString("en-US", { timeZone: timezone }));
  const diffMinutes = Math.round((tzDate.getTime() - utcDate.getTime()) / 60000);
  const sign = diffMinutes >= 0 ? "+" : "-";
  const absMinutes = Math.abs(diffMinutes);
  const hours = String(Math.floor(absMinutes / 60)).padStart(2, "0");
  const minutes = String(absMinutes % 60).padStart(2, "0");
  return `${sign}${hours}:${minutes}`;
}

/**
 * Converts local date (YYYY-MM-DD) and local time (HH:mm) to UTC ISO string.
 * Example: ("2027-01-04", "05:00", "Africa/Lagos") -> "2027-01-04T04:00:00.000Z"
 */
export function localDateTimeToUtcIso(
  dateStr: string,
  timeStr: string,
  timezone: string = DEFAULT_PLAN_TIMEZONE
): string {
  const [h, m] = timeStr.split(":").map(Number);
  const paddedTime = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
  const [y, mon, d] = dateStr.split("-").map(Number);
  const refDate = new Date(Date.UTC(y, mon - 1, d, 12, 0, 0));
  const offset = getTimezoneOffsetString(refDate, timezone);

  const localIsoWithOffset = `${dateStr}T${paddedTime}${offset}`;
  const parsed = new Date(localIsoWithOffset);
  return parsed.toISOString();
}

/**
 * Formats a time range for display in the given timezone (e.g. "05:00 - 06:00 WAT").
 */
export function formatTimeRange(
  startAtIso: string,
  endAtIso: string,
  timezone: string = DEFAULT_PLAN_TIMEZONE
): string {
  const start = new Date(startAtIso);
  const end = new Date(endAtIso);

  const formatOptions: Intl.DateTimeFormatOptions = {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  };

  const startFormatted = new Intl.DateTimeFormat("en-GB", formatOptions).format(start);
  const endFormatted = new Intl.DateTimeFormat("en-GB", formatOptions).format(end);

  return `${startFormatted} – ${endFormatted}`;
}
