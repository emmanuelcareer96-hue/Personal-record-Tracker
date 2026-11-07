import { describe, it, expect } from "vitest";
import { getWeekBounds, getMonthBounds, getMonthDaysArray } from "@/lib/rollups/periods";
import { aggregateRecords, buildDailyHeatmapBreakdown } from "@/lib/rollups/aggregator";
import { EnrichedRecord } from "@/types/records";

describe("Rollup Periods & Timezone Boundary Math", () => {
  it("calculates Monday-Sunday week boundaries correctly", () => {
    // 2026-11-06 is Friday
    const bounds = getWeekBounds("2026-11-06", 1, "UTC");
    expect(bounds.periodStart).toBe("2026-11-02"); // Monday
    expect(bounds.periodEnd).toBe("2026-11-08"); // Sunday
  });

  it("calculates Sunday-Saturday week boundaries correctly", () => {
    // 2026-11-06 is Friday
    const bounds = getWeekBounds("2026-11-06", 0, "UTC");
    expect(bounds.periodStart).toBe("2026-11-01"); // Sunday
    expect(bounds.periodEnd).toBe("2026-11-07"); // Saturday
  });

  it("handles weeks spanning two calendar months seamlessly", () => {
    // 2026-11-01 is Sunday. With Monday start, week began in October!
    const bounds = getWeekBounds("2026-11-01", 1, "UTC");
    expect(bounds.periodStart).toBe("2026-10-26"); // October 26
    expect(bounds.periodEnd).toBe("2026-11-01"); // November 1
  });

  it("calculates month boundaries for 30-day and 31-day months", () => {
    const novBounds = getMonthBounds("2026-11-15", "UTC");
    expect(novBounds.periodStart).toBe("2026-11-01");
    expect(novBounds.periodEnd).toBe("2026-11-30");

    const octBounds = getMonthBounds("2026-10-15", "UTC");
    expect(octBounds.periodStart).toBe("2026-10-01");
    expect(octBounds.periodEnd).toBe("2026-10-31");
  });

  it("generates correct number of days for calendar month heatmap", () => {
    const days = getMonthDaysArray(2026, 11); // November
    expect(days.length).toBe(30);
    expect(days[0]).toBe("2026-11-01");
    expect(days[29]).toBe("2026-11-30");
  });
});

describe("Rollup Aggregator Engine & Idempotency", () => {
  const sampleRecords: EnrichedRecord[] = [
    {
      id: "rec-1",
      user_id: "user-123",
      type: "task",
      category_id: null,
      occurred_at: "2026-11-06T10:00:00Z",
      title: "Task Done",
      numeric_value: null,
      unit: null,
      status: "done",
      payload: { priority: "high" },
      deleted_at: null,
      created_at: "2026-11-06T10:00:00Z",
      updated_at: "2026-11-06T10:00:00Z",
    },
    {
      id: "rec-2",
      user_id: "user-123",
      type: "task",
      category_id: null,
      occurred_at: "2026-11-06T11:00:00Z",
      title: "Task Todo",
      numeric_value: null,
      unit: null,
      status: "todo",
      payload: { priority: "medium" },
      deleted_at: null,
      created_at: "2026-11-06T11:00:00Z",
      updated_at: "2026-11-06T11:00:00Z",
    },
    {
      id: "rec-3",
      user_id: "user-123",
      type: "task",
      category_id: null,
      occurred_at: "2026-11-06T12:00:00Z",
      title: "Soft Deleted Task",
      numeric_value: null,
      unit: null,
      status: "done",
      payload: { priority: "low" },
      deleted_at: "2026-11-06T13:00:00Z", // Soft deleted!
      created_at: "2026-11-06T12:00:00Z",
      updated_at: "2026-11-06T13:00:00Z",
    },
    {
      id: "rec-4",
      user_id: "user-123",
      type: "habit",
      category_id: null,
      occurred_at: "2026-11-06T08:00:00Z",
      title: "Morning Routine",
      numeric_value: 1,
      unit: "times",
      status: "done",
      payload: { target_daily: 1 },
      deleted_at: null,
      created_at: "2026-11-06T08:00:00Z",
      updated_at: "2026-11-06T08:00:00Z",
    },
    {
      id: "rec-5",
      user_id: "user-123",
      type: "time",
      category_id: null,
      occurred_at: "2026-11-06T14:00:00Z",
      title: "Engineering",
      numeric_value: 120,
      unit: "minutes",
      status: null,
      payload: { duration_minutes: 120 },
      deleted_at: null,
      created_at: "2026-11-06T14:00:00Z",
      updated_at: "2026-11-06T14:00:00Z",
    },
    {
      id: "rec-6",
      user_id: "user-123",
      type: "money",
      category_id: null,
      occurred_at: "2026-11-06T15:00:00Z",
      title: "Consulting",
      numeric_value: 500,
      unit: "USD",
      status: null,
      payload: { transaction_type: "income" },
      deleted_at: null,
      created_at: "2026-11-06T15:00:00Z",
      updated_at: "2026-11-06T15:00:00Z",
    },
    {
      id: "rec-7",
      user_id: "user-123",
      type: "money",
      category_id: null,
      occurred_at: "2026-11-06T16:00:00Z",
      title: "Groceries",
      numeric_value: 75.25,
      unit: "USD",
      status: null,
      payload: { transaction_type: "expense" },
      deleted_at: null,
      created_at: "2026-11-06T16:00:00Z",
      updated_at: "2026-11-06T16:00:00Z",
    },
    {
      id: "rec-8",
      user_id: "user-123",
      type: "journal",
      category_id: null,
      occurred_at: "2026-11-06T20:00:00Z",
      title: "Daily Journal",
      numeric_value: null,
      unit: null,
      status: null,
      payload: { mood: 5, body: "Great day!" },
      deleted_at: null,
      created_at: "2026-11-06T20:00:00Z",
      updated_at: "2026-11-06T20:00:00Z",
    },
  ];

  it("ignores soft-deleted records in metrics", () => {
    const metrics = aggregateRecords(sampleRecords);
    // There were 3 tasks, but 1 was soft-deleted -> total active tasks must be 2
    expect(metrics.tasks.total).toBe(2);
    expect(metrics.tasks.completed).toBe(1);
    expect(metrics.tasks.todo).toBe(1);
    expect(metrics.tasks.completion_rate).toBe(0.5);
    expect(metrics.records_count).toBe(7); // 8 total - 1 soft-deleted
  });

  it("calculates accurate monetary net, time totals, and habits", () => {
    const metrics = aggregateRecords(sampleRecords);
    expect(metrics.habits.completed_count).toBe(1);
    expect(metrics.time.total_minutes).toBe(120);
    expect(metrics.time.total_hours).toBe(2);
    expect(metrics.money.income).toBe(500);
    expect(metrics.money.expense).toBe(75.25);
    expect(metrics.money.net).toBe(424.75);
    expect(metrics.journal.average_mood).toBe(5);
  });

  it("guarantees idempotent deterministic output", () => {
    const run1 = aggregateRecords(sampleRecords);
    const run2 = aggregateRecords(sampleRecords);
    expect(run1).toEqual(run2);
  });

  it("handles completely empty periods cleanly without NaN or exceptions", () => {
    const metrics = aggregateRecords([]);
    expect(metrics.records_count).toBe(0);
    expect(metrics.tasks.total).toBe(0);
    expect(metrics.tasks.completion_rate).toBe(0);
    expect(metrics.habits.completed_count).toBe(0);
    expect(metrics.time.total_minutes).toBe(0);
    expect(metrics.money.net).toBe(0);
    expect(metrics.journal.average_mood).toBeNull();
  });

  it("builds accurate daily heatmap intensity breakdown", () => {
    const days = ["2026-11-05", "2026-11-06", "2026-11-07"];
    const breakdown = buildDailyHeatmapBreakdown(sampleRecords, days);

    // 2026-11-05 had 0 records
    expect(breakdown["2026-11-05"].records_count).toBe(0);
    expect(breakdown["2026-11-05"].intensity).toBe(0);

    // 2026-11-06 had 7 active records -> intensity = 3 or 4
    expect(breakdown["2026-11-06"].records_count).toBe(7);
    expect(breakdown["2026-11-06"].intensity).toBe(3);
    expect(breakdown["2026-11-06"].average_mood).toBe(5);
  });

  it("calculates week-over-week metric deltas accurately", () => {
    const currentWeekMetrics = aggregateRecords(sampleRecords);
    const prevWeekMetrics = {
      ...currentWeekMetrics,
      tasks: { ...currentWeekMetrics.tasks, completed: 0, completion_rate: 0 },
      time: { ...currentWeekMetrics.time, total_hours: 1 },
      money: { ...currentWeekMetrics.money, net: 200 },
    };

    // Current has 1/2 completed = 50%, prev had 0% -> +50% diff
    const currentTaskPercent = Math.round((currentWeekMetrics.tasks.completed / currentWeekMetrics.tasks.total) * 100);
    const prevTaskPercent = Math.round((prevWeekMetrics.tasks.completed / prevWeekMetrics.tasks.total) * 100);
    expect(currentTaskPercent - prevTaskPercent).toBe(50);

    // Hours diff: 2h vs 1h = +1h
    expect(currentWeekMetrics.time.total_hours - prevWeekMetrics.time.total_hours).toBe(1);

    // Net cashflow diff: 424.75 - 200 = 224.75
    expect(currentWeekMetrics.money.net - prevWeekMetrics.money.net).toBe(224.75);
  });

  it("ensures week and month UTC boundaries use clean [start, end) intervals without 23:59:59.999 clipping (BUG-10)", () => {
    const weekBounds = getWeekBounds("2026-11-06", 1, "America/New_York");
    // Start of week: Monday Nov 2 at 00:00:00 NY = 2026-11-02T05:00:00.000Z
    expect(weekBounds.startUtc).toBe("2026-11-02T05:00:00.000Z");
    // End of week: Monday Nov 9 at 00:00:00 NY = 2026-11-09T05:00:00.000Z
    expect(weekBounds.endUtc).toBe("2026-11-09T05:00:00.000Z");

    const monthBounds = getMonthBounds("2026-11-15", "UTC");
    expect(monthBounds.startUtc).toBe("2026-11-01T00:00:00.000Z");
    // End of month: Dec 1 at 00:00:00 UTC
    expect(monthBounds.endUtc).toBe("2026-12-01T00:00:00.000Z");
  });

  it("maps records to the correct local calendar day when user is in a non-UTC timezone (BUG-14)", () => {
    // Record at 2026-11-06 23:30 UTC is 2026-11-07 08:30 in Tokyo (+9)
    const lateUtcRecord: EnrichedRecord = {
      id: "rec-tokyo-1",
      user_id: "user-123",
      type: "task",
      category_id: null,
      occurred_at: "2026-11-06T23:30:00.000Z",
      title: "Late task",
      numeric_value: null,
      unit: null,
      status: "done",
      payload: {},
      deleted_at: null,
      created_at: "2026-11-06T23:30:00.000Z",
      updated_at: "2026-11-06T23:30:00.000Z",
    };

    const days = ["2026-11-06", "2026-11-07"];
    // In UTC, it belongs to 2026-11-06
    const utcBreakdown = buildDailyHeatmapBreakdown([lateUtcRecord], days, "UTC");
    expect(utcBreakdown["2026-11-06"].records_count).toBe(1);
    expect(utcBreakdown["2026-11-07"].records_count).toBe(0);

    // In Asia/Tokyo, it belongs to 2026-11-07
    const tokyoBreakdown = buildDailyHeatmapBreakdown([lateUtcRecord], days, "Asia/Tokyo");
    expect(tokyoBreakdown["2026-11-06"].records_count).toBe(0);
    expect(tokyoBreakdown["2026-11-07"].records_count).toBe(1);
  });
});
