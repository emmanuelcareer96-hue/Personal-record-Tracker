import { createServiceClient } from "@/lib/supabase/service";

export type AlertTier = "pre_alert" | "start_alert" | "nudge" | "strong_alarm" | "end_of_day_missed";

export interface ScheduledNotificationPayload {
  title: string;
  body: string;
  voiceText: string;
  soundType: "chime_gentle" | "chime_start" | "chime_nudge" | "alarm_urgent";
  actionUrl: string;
  taskCategory: string;
  targetValue: number;
  unit: string;
}

export interface GeneratedScheduleItem {
  user_id: string;
  occurrence_id: string;
  channel: "in_app" | "web_push";
  scheduled_for: string;
  alert_tier: AlertTier;
  payload: ScheduledNotificationPayload;
  status: "pending";
}

export interface SchedulerPreferences {
  preAlertOffsetMinutes?: number;
  nudgeOffsetMinutes?: number;
  strongAlarmOffsetMinutes?: number;
}

/**
 * Builds the standard 4-tier alert schedule for a dated task occurrence.
 */
export function buildScheduleItemsForOccurrence(
  userId: string,
  occurrence: {
    id: string;
    title: string;
    start_at: string;
    task_category: string;
    target_value: number;
    unit: string;
  },
  prefs?: SchedulerPreferences
): GeneratedScheduleItem[] {
  const startMs = new Date(occurrence.start_at).getTime();
  const preMs = startMs - (prefs?.preAlertOffsetMinutes ?? 15) * 60 * 1000;
  const nudgeMs = startMs + (prefs?.nudgeOffsetMinutes ?? 10) * 60 * 1000;
  const strongMs = startMs + (prefs?.strongAlarmOffsetMinutes ?? 30) * 60 * 1000;

  const targetSuffix =
    occurrence.target_value > 1
      ? ` Target: ${occurrence.target_value} ${occurrence.unit}.`
      : "";

  const items: GeneratedScheduleItem[] = [
    // 1. Pre-Alert (-15m)
    {
      user_id: userId,
      occurrence_id: occurrence.id,
      channel: "in_app",
      scheduled_for: new Date(preMs).toISOString(),
      alert_tier: "pre_alert",
      payload: {
        title: `Upcoming: ${occurrence.title}`,
        body: `Starts in 15 minutes. Prepare your focus.${targetSuffix}`,
        voiceText: `15 minutes until ${occurrence.title}. Please get ready.`,
        soundType: "chime_gentle",
        actionUrl: "/goals",
        taskCategory: occurrence.task_category,
        targetValue: occurrence.target_value,
        unit: occurrence.unit,
      },
      status: "pending",
    },

    // 2. Start Alert (0m)
    {
      user_id: userId,
      occurrence_id: occurrence.id,
      channel: "in_app",
      scheduled_for: new Date(startMs).toISOString(),
      alert_tier: "start_alert",
      payload: {
        title: `Time for: ${occurrence.title}`,
        body: `Timeblock active now.${targetSuffix}`,
        voiceText: `It is now time for ${occurrence.title}. Let's execute with excellence.`,
        soundType: "chime_start",
        actionUrl: "/goals",
        taskCategory: occurrence.task_category,
        targetValue: occurrence.target_value,
        unit: occurrence.unit,
      },
      status: "pending",
    },

    // 3. Nudge Alert (+10m)
    {
      user_id: userId,
      occurrence_id: occurrence.id,
      channel: "in_app",
      scheduled_for: new Date(nudgeMs).toISOString(),
      alert_tier: "nudge",
      payload: {
        title: `Pending: ${occurrence.title}`,
        body: `Block has been active for 10 minutes. Tap to mark in-progress.${targetSuffix}`,
        voiceText: `You have not started ${occurrence.title}. Open the command center and begin.`,
        soundType: "chime_nudge",
        actionUrl: "/goals",
        taskCategory: occurrence.task_category,
        targetValue: occurrence.target_value,
        unit: occurrence.unit,
      },
      status: "pending",
    },

    // 4. Strong Alarm (+30m)
    {
      user_id: userId,
      occurrence_id: occurrence.id,
      channel: "in_app",
      scheduled_for: new Date(strongMs).toISOString(),
      alert_tier: "strong_alarm",
      payload: {
        title: `URGENT: ${occurrence.title} Unstarted (+30m)`,
        body: `Immediate action required. Strict accountability active.${targetSuffix}`,
        voiceText: `Urgent accountability alert! ${occurrence.title} is 30 minutes unstarted. Step up now.`,
        soundType: "alarm_urgent",
        actionUrl: "/goals",
        taskCategory: occurrence.task_category,
        targetValue: occurrence.target_value,
        unit: occurrence.unit,
      },
      status: "pending",
    },
  ];

  return items;
}

/**
 * Persists notification schedule items for a batch of occurrences into the database.
 */
export async function scheduleNotificationsForOccurrences(
  userId: string,
  occurrences: Array<{
    id: string;
    title: string;
    start_at: string;
    task_category: string;
    target_value: number;
    unit: string;
  }>
) {
  if (!occurrences || occurrences.length === 0) return 0;

  const supabase = createServiceClient() as any;
  const allItems: GeneratedScheduleItem[] = [];

  for (const occ of occurrences) {
    const items = buildScheduleItemsForOccurrence(userId, occ);
    allItems.push(...items);
  }

  const { error } = await supabase.from("notification_schedule").insert(allItems);

  if (error) {
    console.warn("Failed to insert notification schedule:", error.message);
    return 0;
  }

  return allItems.length;
}

/**
 * Cancels all remaining pending notifications for an occurrence when user completes or starts it.
 */
export async function cancelPendingNotificationsForOccurrence(occurrenceId: string) {
  const supabase = createServiceClient() as any;

  const { error } = await supabase
    .from("notification_schedule")
    .update({
      status: "canceled",
      canceled_at: new Date().toISOString(),
    })
    .eq("occurrence_id", occurrenceId)
    .eq("status", "pending");

  if (error) {
    console.warn(`Could not cancel notifications for ${occurrenceId}:`, error.message);
  }
}
