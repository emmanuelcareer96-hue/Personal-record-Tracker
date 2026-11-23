export interface WeekTrackerRow {
  weekNumber: number; // 1 to 52
  quarter: 1 | 2 | 3 | 4;
  startDate: string; // YYYY-MM-DD (Monday)
  endDate: string; // YYYY-MM-DD (Sunday)
  label: string; // e.g. "4 Jan – 10 Jan"
  targetProspects: number;
}

/**
 * Maps the plan's monthly rate to the weekly rate based on the month of the week's Monday (or predominant month).
 * Jan (w1-8): 14
 * Feb (w5-8): 14
 * Mar (w9-13): 28
 * Apr (w14-17): 42
 * May (w18-22): 42
 * Jun (w22-26): 42
 * Jul (w27-30): 42
 * Aug (w31-35): 56
 * Sep (w36-39): 77
 * Oct (w40-43): 63
 * Nov (w44-48): 56
 * Dec (w49-52): 77
 */
export function getWeeklyProspectingTarget(weekNumber: number): number {
  if (weekNumber >= 1 && weekNumber <= 8) return 14;
  if (weekNumber >= 9 && weekNumber <= 13) return 28;
  if (weekNumber >= 14 && weekNumber <= 30) return 42;
  if (weekNumber >= 31 && weekNumber <= 35) return 56;
  if (weekNumber >= 36 && weekNumber <= 39) return 77;
  if (weekNumber >= 40 && weekNumber <= 43) return 63;
  if (weekNumber >= 44 && weekNumber <= 48) return 56;
  if (weekNumber >= 49 && weekNumber <= 52) return 77;
  return 14;
}

function formatDateISO(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const MONTH_NAMES_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

function formatWeekLabel(start: Date, end: Date): string {
  const sDay = start.getUTCDate();
  const sMonth = MONTH_NAMES_SHORT[start.getUTCMonth()];
  const eDay = end.getUTCDate();
  const eMonth = MONTH_NAMES_SHORT[end.getUTCMonth()];

  if (sMonth === eMonth) {
    return `${sDay} ${sMonth} – ${eDay} ${eMonth}`;
  }
  return `${sDay} ${sMonth} – ${eDay} ${eMonth}`;
}

/**
 * Generates the full 52-week calendar starting Monday 4 January 2027 through Sunday 2 January 2028.
 */
export function generate52WeekTracker(year: number = 2027): WeekTrackerRow[] {
  const weeks: WeekTrackerRow[] = [];

  // Week 1 starts Monday 4 January 2027
  let currentMonday = new Date(Date.UTC(year, 0, 4, 0, 0, 0));

  for (let w = 1; w <= 52; w++) {
    const currentSunday = new Date(currentMonday.getTime() + 6 * 24 * 60 * 60 * 1000);

    const quarter: 1 | 2 | 3 | 4 =
      w <= 13 ? 1 : w <= 26 ? 2 : w <= 39 ? 3 : 4;

    weeks.push({
      weekNumber: w,
      quarter,
      startDate: formatDateISO(currentMonday),
      endDate: formatDateISO(currentSunday),
      label: formatWeekLabel(currentMonday, currentSunday),
      targetProspects: getWeeklyProspectingTarget(w),
    });

    // Advance to next Monday
    currentMonday = new Date(currentMonday.getTime() + 7 * 24 * 60 * 60 * 1000);
  }

  return weeks;
}
