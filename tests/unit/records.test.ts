import { describe, it, expect } from "vitest";
import { calculateDayMetrics } from "@/lib/services/records";
import { getUtcBoundsForLocalDate, getTodayDateInTimezone } from "@/lib/utils/dates";
import { EnrichedRecord } from "@/types/records";

describe("Day Metrics Calculation Engine", () => {
  it("computes accurate task completion metrics", () => {
    const mockRecords: EnrichedRecord[] = [
      {
        id: "1",
        user_id: "user1",
        type: "task",
        category_id: null,
        occurred_at: "2026-11-06T10:00:00Z",
        title: "Task 1",
        numeric_value: null,
        unit: null,
        status: "done",
        payload: { priority: "high" },
        deleted_at: null,
        created_at: "2026-11-06T10:00:00Z",
        updated_at: "2026-11-06T10:00:00Z",
      },
      {
        id: "2",
        user_id: "user1",
        type: "task",
        category_id: null,
        occurred_at: "2026-11-06T11:00:00Z",
        title: "Task 2",
        numeric_value: null,
        unit: null,
        status: "todo",
        payload: { priority: "low" },
        deleted_at: null,
        created_at: "2026-11-06T11:00:00Z",
        updated_at: "2026-11-06T11:00:00Z",
      },
    ];

    const metrics = calculateDayMetrics(mockRecords);
    expect(metrics.tasks.total).toBe(2);
    expect(metrics.tasks.completed).toBe(1);
    expect(metrics.tasks.todo).toBe(1);
    expect(metrics.tasks.completion_rate).toBe(0.5);
    expect(metrics.tasks.by_priority.high).toBe(1);
    expect(metrics.tasks.by_priority.low).toBe(1);
  });

  it("computes accurate financial net cashflow", () => {
    const mockRecords: EnrichedRecord[] = [
      {
        id: "3",
        user_id: "user1",
        type: "money",
        category_id: null,
        occurred_at: "2026-11-06T12:00:00Z",
        title: "Client Payment",
        numeric_value: 1200,
        unit: "USD",
        status: null,
        payload: { transaction_type: "income" },
        deleted_at: null,
        created_at: "2026-11-06T12:00:00Z",
        updated_at: "2026-11-06T12:00:00Z",
      },
      {
        id: "4",
        user_id: "user1",
        type: "money",
        category_id: null,
        occurred_at: "2026-11-06T14:00:00Z",
        title: "Lunch Groceries",
        numeric_value: 45.5,
        unit: "USD",
        status: null,
        payload: { transaction_type: "expense" },
        deleted_at: null,
        created_at: "2026-11-06T14:00:00Z",
        updated_at: "2026-11-06T14:00:00Z",
      },
    ];

    const metrics = calculateDayMetrics(mockRecords);
    expect(metrics.money.income).toBe(1200);
    expect(metrics.money.expense).toBe(45.5);
    expect(metrics.money.net).toBe(1154.5);
  });

  it("computes focus time hours and minutes correctly", () => {
    const mockRecords: EnrichedRecord[] = [
      {
        id: "5",
        user_id: "user1",
        type: "time",
        category_id: null,
        occurred_at: "2026-11-06T09:00:00Z",
        title: "Coding session 1",
        numeric_value: 90,
        unit: "minutes",
        status: null,
        payload: { duration_minutes: 90 },
        deleted_at: null,
        created_at: "2026-11-06T09:00:00Z",
        updated_at: "2026-11-06T09:00:00Z",
      },
      {
        id: "6",
        user_id: "user1",
        type: "time",
        category_id: null,
        occurred_at: "2026-11-06T14:00:00Z",
        title: "Coding session 2",
        numeric_value: 60,
        unit: "minutes",
        status: null,
        payload: { duration_minutes: 60 },
        deleted_at: null,
        created_at: "2026-11-06T14:00:00Z",
        updated_at: "2026-11-06T14:00:00Z",
      },
    ];

    const metrics = calculateDayMetrics(mockRecords);
    expect(metrics.time.total_minutes).toBe(150);
    expect(metrics.time.total_hours).toBe(2.5);
  });

  it("handles zero records cleanly without errors (empty day)", () => {
    const metrics = calculateDayMetrics([]);
    expect(metrics.tasks.total).toBe(0);
    expect(metrics.tasks.completion_rate).toBe(0);
    expect(metrics.habits.completed_count).toBe(0);
    expect(metrics.time.total_minutes).toBe(0);
    expect(metrics.money.net).toBe(0);
    expect(metrics.journal.average_mood).toBeNull();
  });
});

describe("Timezone Date Boundary Utilities", () => {
  it("determines UTC bounds for date in America/New_York (UTC-5)", () => {
    const bounds = getUtcBoundsForLocalDate("2026-11-06", "America/New_York");
    // 2026-11-06 00:00 EST is 2026-11-06 05:00 UTC
    expect(bounds.startUtc).toBe("2026-11-06T05:00:00.000Z");
    expect(bounds.endUtc).toBe("2026-11-07T05:00:00.000Z");
  });

  it("determines UTC bounds for date in UTC", () => {
    const bounds = getUtcBoundsForLocalDate("2026-11-06", "UTC");
    expect(bounds.startUtc).toBe("2026-11-06T00:00:00.000Z");
    expect(bounds.endUtc).toBe("2026-11-07T00:00:00.000Z");
  });

  it("returns a formatted date string for today", () => {
    const today = getTodayDateInTimezone("UTC");
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("All Records Query Engine", () => {
  it("queries paginated historical records with limit and offset", async () => {
    const { getAllRecords } = await import("@/lib/services/records");
    const result = await getAllRecords("d0000000-0000-0000-0000-000000000001", {
      limit: 10,
      offset: 0,
    });
    expect(result.records).toBeDefined();
    expect(Array.isArray(result.records)).toBe(true);
    expect(result.records.length).toBeLessThanOrEqual(10);
    expect(result.total).toBeGreaterThan(0);
  });
});
