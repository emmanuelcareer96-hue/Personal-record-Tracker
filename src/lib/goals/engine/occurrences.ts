import { createServiceClient } from "@/lib/supabase/service";
import {
  getDayOfWeekFromDate,
  getMonthFromDate,
  localDateTimeToUtcIso,
  DEFAULT_PLAN_TIMEZONE,
} from "./dates";

export interface GeneratedOccurrence {
  rule_id?: string | null;
  plan_id: string;
  user_id: string;
  key_result_id?: string | null;
  date: string;
  start_at: string;
  end_at: string;
  title: string;
  task_category: string;
  target_value: number;
  actual_value: number;
  unit: string;
  status: "pending" | "in_progress" | "done" | "partial" | "missed" | "skipped" | "carried";
}

// Monthly daily prospect commitments (Section 4.3):
// Jan: 2, Feb: 2, Mar: 4, Apr: 6, May: 6, Jun: 6, Jul: 6, Aug: 8, Sep: 11, Oct: 9, Nov: 8, Dec: 11
export const MONTHLY_DAILY_PROSPECTS: Record<number, number> = {
  1: 2,
  2: 2,
  3: 4,
  4: 6,
  5: 6,
  6: 6,
  7: 6,
  8: 8,
  9: 11,
  10: 9,
  11: 8,
  12: 11,
};

// Night hours per month (Section 4.3):
// Jan-Jul: 1h (3 nights/wk), Aug: 2h (5 nights/wk), Sep: 3.5h, Oct: 2.5h, Nov: 2h, Dec: 3.5h
export const MONTHLY_NIGHT_HOURS: Record<number, { hours: number; nightsPerWeek: number; nightDays: number[] }> = {
  1: { hours: 1, nightsPerWeek: 3, nightDays: [1, 3, 5] }, // Mon, Wed, Fri
  2: { hours: 1, nightsPerWeek: 3, nightDays: [1, 3, 5] },
  3: { hours: 1, nightsPerWeek: 3, nightDays: [1, 3, 5] },
  4: { hours: 1, nightsPerWeek: 3, nightDays: [1, 3, 5] },
  5: { hours: 1, nightsPerWeek: 3, nightDays: [1, 3, 5] },
  6: { hours: 1, nightsPerWeek: 3, nightDays: [1, 3, 5] },
  7: { hours: 1, nightsPerWeek: 3, nightDays: [1, 3, 5] },
  8: { hours: 2, nightsPerWeek: 5, nightDays: [1, 2, 3, 4, 5] }, // Mon-Fri
  9: { hours: 3.5, nightsPerWeek: 5, nightDays: [1, 2, 3, 4, 5] },
  10: { hours: 2.5, nightsPerWeek: 5, nightDays: [1, 2, 3, 4, 5] },
  11: { hours: 2, nightsPerWeek: 5, nightDays: [1, 2, 3, 4, 5] },
  12: { hours: 3.5, nightsPerWeek: 5, nightDays: [1, 2, 3, 4, 5] },
};

/**
 * Calculates end time string for night session given start (19:30) and duration in hours.
 */
function getNightEndTime(durationHours: number): string {
  const startMinutes = 19 * 60 + 30; // 19:30 = 1170 mins
  const totalMinutes = startMinutes + Math.round(durationHours * 60);
  const endH = Math.floor(totalMinutes / 60);
  const endM = totalMinutes % 60;
  return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
}

/**
 * Generates timetable occurrences for a single date without writing to DB.
 */
export function buildOccurrencesForDate(
  userId: string,
  planId: string,
  dateStr: string,
  timezone: string = DEFAULT_PLAN_TIMEZONE,
  keyResultIds?: {
    prayerId?: string | null;
    bibleId?: string | null;
    prospectsId?: string | null;
    booksId?: string | null;
  }
): GeneratedOccurrence[] {
  const dayOfWeek = getDayOfWeekFromDate(dateStr); // 0=Sun, 1=Mon, ..., 6=Sat
  const month = getMonthFromDate(dateStr); // 1..12
  const isWorkday = dayOfWeek >= 1 && dayOfWeek <= 5;
  const isFriday = dayOfWeek === 5;
  const isSaturday = dayOfWeek === 6;
  const isSunday = dayOfWeek === 0;

  const dailyProspects = MONTHLY_DAILY_PROSPECTS[month] ?? 2;
  const morningProspects = Math.min(6, dailyProspects);
  const nightProspects = dailyProspects > 6 ? dailyProspects - 6 : 0;

  // Bible chapters: Jan to Oct (finished 25 Oct) = 4 chapters; Nov-Dec = 0.
  const isBeforeBibleFinish = dateStr <= "2027-10-25";
  const bibleChapters = isBeforeBibleFinish ? 4 : 0;

  const occurrences: GeneratedOccurrence[] = [];

  // Helper to push an occurrence
  const add = (
    startTime: string,
    endTime: string,
    title: string,
    taskCategory: string,
    targetValue: number,
    unit: string,
    keyResultId?: string | null
  ) => {
    occurrences.push({
      plan_id: planId,
      user_id: userId,
      key_result_id: keyResultId ?? null,
      date: dateStr,
      start_at: localDateTimeToUtcIso(dateStr, startTime, timezone),
      end_at: localDateTimeToUtcIso(dateStr, endTime, timezone),
      title,
      task_category: taskCategory,
      target_value: targetValue,
      actual_value: 0,
      unit,
      status: "pending",
    });
  };

  // 1. Every Day (Mon-Sun): Morning Prayer (05:00 - 06:00)
  add("05:00", "06:00", "Morning Prayer (1 Hour)", "spiritual_prayer", 1, "hours", keyResultIds?.prayerId);

  // 2. Every Day (Mon-Sun): Bible Reading (06:00 - 06:45)
  if (bibleChapters > 0) {
    add("06:00", "06:45", `Bible Reading (${bibleChapters} Chapters)`, "spiritual_bible", bibleChapters, "chapters", keyResultIds?.bibleId);
  } else {
    add("06:00", "06:45", "Spiritual Meditation & Scripture Review", "spiritual_bible", 1, "session", keyResultIds?.bibleId);
  }

  // 3. Mon-Sat: Morning Exercise & Preparation (06:45 - 08:45)
  if (!isSunday) {
    add("06:45", "08:45", "Exercise (30 min), Bath, Breakfast, Travel", "health_exercise", 1, "routine");
  }

  // 4. Workday Routines (Mon-Fri)
  if (isWorkday) {
    // 09:30 - 10:00: Devotion
    add("09:30", "10:00", "Team Devotion & Today's Target Declaration", "business_routine", 1, "routine");

    // 10:00 - 12:00: Morning Prospecting Basic
    add("10:00", "12:00", `Morning Prospecting Basic (${morningProspects} prospects)`, "business_prospecting", morningProspects, "prospects", keyResultIds?.prospectsId);

    // 12:00 - 12:30: Lunch
    add("12:00", "12:30", "Break and Lunch", "health_nutrition", 1, "routine");

    // 12:30 - 13:30: Book Reading
    add("12:30", "13:30", "Study & Reading: Bible & 4 Books (20 pages)", "growth_reading", 20, "pages", keyResultIds?.booksId);

    // Afternoon Block 1 (13:30 - 14:30)
    if (isFriday) {
      add("13:30", "14:30", "Friday Weekly Numbers Review & Uplines Report", "review_weekly", 1, "review");
    } else {
      add("13:30", "14:30", "Skills and Leadership Training", "business_training", 1, "session");
    }

    // Afternoon Block 2 (14:30 - 15:30 / Fri 14:30 - 14:45)
    if (isFriday) {
      add("14:30", "14:45", "Friday Weekend & Next Week Plan", "business_planning", 1, "session");
      add("14:45", "15:00", "Friday Daily Review", "review_daily", 1, "review");
    } else {
      add("14:30", "15:30", "Planning Office, Event, Budget & 15-min Walk", "business_planning", 1, "session");
      add("15:30", "16:45", "Follow-up Prospects, Team & Daily Report", "business_followup", 1, "session");
      add("16:45", "17:00", "Daily Review & Tomorrow's Top 3", "review_daily", 1, "review");
    }
  }

  // 5. Saturday Routine
  if (isSaturday) {
    add("10:00", "12:00", `Saturday Prospecting Basic (${morningProspects} prospects)`, "business_prospecting", morningProspects, "prospects", keyResultIds?.prospectsId);
    add("12:30", "15:00", "Saturday Field Outreach & Downline Meetings", "business_routine", 1, "session");
  }

  // 6. Sunday Routine
  if (isSunday) {
    add("10:00", "12:00", `Sunday Prospecting Basic (${morningProspects} prospects)`, "business_prospecting", morningProspects, "prospects", keyResultIds?.prospectsId);
    add("12:30", "15:00", "Sunday Family & Outreach", "health_routine", 1, "routine");
    add("16:00", "17:00", "Sunday Weekly Plan Review & Next Week Prep", "review_weekly", 1, "review");
  }

  // 7. Night Session (if scheduled for this day of week in this month)
  const nightConfig = MONTHLY_NIGHT_HOURS[month];
  if (nightConfig && nightConfig.nightDays.includes(dayOfWeek)) {
    const endTime = getNightEndTime(nightConfig.hours);
    const nightTitle = nightProspects > 0
      ? `Night Session: Online Prospecting (${nightProspects} prospects) & Team Zoom`
      : `Night Session: Follow-ups, Team Zoom & Daily Report (${nightConfig.hours} hr)`;

    add(
      "19:30",
      endTime,
      nightTitle,
      "business_night",
      nightProspects > 0 ? nightProspects : nightConfig.hours,
      nightProspects > 0 ? "prospects" : "hours",
      nightProspects > 0 ? keyResultIds?.prospectsId : null
    );
  }

  return occurrences;
}

/**
 * Gets or creates occurrences for a user and active goal plan for a given date.
 */
export async function getOrCreateOccurrencesForDate(
  userId: string,
  dateStr: string
) {
  const supabase = createServiceClient() as any;

  // 1. Fetch user's active plan
  const { data: plan, error: planError } = await supabase
    .from("goal_plans")
    .select("id, timezone")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (planError || !plan) {
    return { plan: null, occurrences: [] };
  }

  const planId = plan.id;
  const timezone = plan.timezone || DEFAULT_PLAN_TIMEZONE;

  // 2. Query existing occurrences for this date
  const { data: existingOccurrences, error: occError } = await supabase
    .from("occurrences")
    .select("*")
    .eq("user_id", userId)
    .eq("plan_id", planId)
    .eq("date", dateStr)
    .order("start_at", { ascending: true });

  if (occError) {
    throw new Error(`Failed to load occurrences: ${occError.message}`);
  }

  if (existingOccurrences && existingOccurrences.length > 0) {
    return { plan, occurrences: existingOccurrences };
  }

  // 3. Fetch Key Result IDs to link occurrences
  const { data: keyResults } = await supabase
    .from("key_results")
    .select("id, title")
    .eq("user_id", userId);

  let prayerId: string | null = null;
  let bibleId: string | null = null;
  let prospectsId: string | null = null;
  let booksId: string | null = null;

  if (keyResults) {
    for (const kr of keyResults) {
      const lower = kr.title.toLowerCase();
      if (lower.includes("pray")) prayerId = kr.id;
      else if (lower.includes("bible")) bibleId = kr.id;
      else if (lower.includes("prospect")) prospectsId = kr.id;
      else if (lower.includes("book")) booksId = kr.id;
    }
  }

  // 4. Generate occurrences
  const newOccurrences = buildOccurrencesForDate(userId, planId, dateStr, timezone, {
    prayerId,
    bibleId,
    prospectsId,
    booksId,
  });

  if (newOccurrences.length === 0) {
    return { plan, occurrences: [] };
  }

  // 5. Insert into DB
  const { data: inserted, error: insertError } = await supabase
    .from("occurrences")
    .insert(newOccurrences)
    .select("*")
    .order("start_at", { ascending: true });

  if (insertError) {
    throw new Error(`Failed to insert occurrences: ${insertError.message}`);
  }

  return { plan, occurrences: inserted || [] };
}
