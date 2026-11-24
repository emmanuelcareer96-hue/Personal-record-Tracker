import { describe, it, expect } from "vitest";
import {
  buildScheduleItemsForOccurrence,
  AlertTier,
} from "@/lib/goals/notifications/scheduler";

describe("Notification & Alarm Scheduler Engine", () => {
  const userId = "00000000-0000-0000-0000-000000000001";
  const occurrence = {
    id: "occ-12345",
    title: "Morning Prospecting Basic",
    start_at: "2027-01-04T09:00:00.000Z", // 10:00 WAT
    task_category: "business_prospecting",
    target_value: 2,
    unit: "prospects",
  };

  it("builds the standard 4 alert tiers with exact timing offsets", () => {
    const items = buildScheduleItemsForOccurrence(userId, occurrence);

    expect(items).toHaveLength(4);

    const tiers: AlertTier[] = ["pre_alert", "start_alert", "nudge", "strong_alarm"];
    expect(items.map((i) => i.alert_tier)).toEqual(tiers);

    const startMs = new Date(occurrence.start_at).getTime();

    // 1. Pre-Alert (-15m)
    const preAlert = items.find((i) => i.alert_tier === "pre_alert");
    expect(preAlert).toBeDefined();
    expect(new Date(preAlert!.scheduled_for).getTime()).toBe(startMs - 15 * 60 * 1000);
    expect(preAlert!.payload.soundType).toBe("chime_gentle");
    expect(preAlert!.payload.voiceText).toContain("15 minutes until Morning Prospecting Basic");

    // 2. Start Alert (0m)
    const startAlert = items.find((i) => i.alert_tier === "start_alert");
    expect(startAlert).toBeDefined();
    expect(new Date(startAlert!.scheduled_for).getTime()).toBe(startMs);
    expect(startAlert!.payload.soundType).toBe("chime_start");
    expect(startAlert!.payload.voiceText).toContain("It is now time for Morning Prospecting Basic");

    // 3. Nudge Alert (+10m)
    const nudge = items.find((i) => i.alert_tier === "nudge");
    expect(nudge).toBeDefined();
    expect(new Date(nudge!.scheduled_for).getTime()).toBe(startMs + 10 * 60 * 1000);
    expect(nudge!.payload.soundType).toBe("chime_nudge");
    expect(nudge!.payload.voiceText).toContain("You have not started Morning Prospecting Basic");

    // 4. Strong Alarm (+30m)
    const strongAlarm = items.find((i) => i.alert_tier === "strong_alarm");
    expect(strongAlarm).toBeDefined();
    expect(new Date(strongAlarm!.scheduled_for).getTime()).toBe(startMs + 30 * 60 * 1000);
    expect(strongAlarm!.payload.soundType).toBe("alarm_urgent");
    expect(strongAlarm!.payload.voiceText).toContain("Urgent accountability alert!");
  });

  it("respects customized user preference timing offsets", () => {
    const customPrefs = {
      preAlertOffsetMinutes: 20,
      nudgeOffsetMinutes: 15,
      strongAlarmOffsetMinutes: 45,
    };

    const items = buildScheduleItemsForOccurrence(userId, occurrence, customPrefs);
    const startMs = new Date(occurrence.start_at).getTime();

    const preAlert = items.find((i) => i.alert_tier === "pre_alert");
    expect(new Date(preAlert!.scheduled_for).getTime()).toBe(startMs - 20 * 60 * 1000);

    const nudge = items.find((i) => i.alert_tier === "nudge");
    expect(new Date(nudge!.scheduled_for).getTime()).toBe(startMs + 15 * 60 * 1000);

    const strongAlarm = items.find((i) => i.alert_tier === "strong_alarm");
    expect(new Date(strongAlarm!.scheduled_for).getTime()).toBe(startMs + 45 * 60 * 1000);
  });

  it("embeds target quantity and units into spoken text when target > 1", () => {
    const items = buildScheduleItemsForOccurrence(userId, occurrence);
    const preAlert = items.find((i) => i.alert_tier === "pre_alert");
    expect(preAlert!.payload.body).toContain("Target: 2 prospects");
  });
});
