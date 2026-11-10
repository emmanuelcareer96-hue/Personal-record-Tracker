import { describe, it, expect } from "vitest";
import {
  createRecordSchema,
  taskPayloadSchema,
  habitPayloadSchema,
  timePayloadSchema,
  moneyPayloadSchema,
  journalPayloadSchema,
} from "@/lib/validations/records";
import { categorySchema } from "@/lib/validations/categories";
import { profileUpdateSchema } from "@/lib/validations/profile";

describe("Record Payload Validations", () => {
  it("validates a Task record payload", () => {
    const task = taskPayloadSchema.parse({
      priority: "high",
      due_date: new Date().toISOString(),
    });
    expect(task.priority).toBe("high");

    const fullTask = createRecordSchema.parse({
      type: "task",
      title: "Complete PR review",
      status: "todo",
      payload: task,
    });
    expect(fullTask.title).toBe("Complete PR review");
    expect(fullTask.type).toBe("task");
  });

  it("validates a Habit record payload", () => {
    const habit = habitPayloadSchema.parse({
      target_daily: 1,
      target_weekly: 5,
      habit_type: "boolean",
    });
    expect(habit.target_weekly).toBe(5);

    const fullHabit = createRecordSchema.parse({
      type: "habit",
      title: "Morning 20m workout",
      numeric_value: 1,
      unit: "times",
      status: "done",
      payload: habit,
    });
    expect(fullHabit.numeric_value).toBe(1);
  });

  it("validates a Time log record payload", () => {
    const time = timePayloadSchema.parse({
      activity: "Deep Coding",
      duration_minutes: 120,
    });
    expect(time.duration_minutes).toBe(120);

    const fullTime = createRecordSchema.parse({
      type: "time",
      title: "Building rollup engine",
      numeric_value: 120,
      unit: "minutes",
      payload: time,
    });
    expect(fullTime.numeric_value).toBe(120);
  });

  it("validates a Money record payload (income and expense)", () => {
    const expense = moneyPayloadSchema.parse({
      transaction_type: "expense",
      note: "Groceries",
    });
    expect(expense.transaction_type).toBe("expense");

    const fullExpense = createRecordSchema.parse({
      type: "money",
      title: "Supermarket run",
      numeric_value: 84.5,
      unit: "USD",
      payload: expense,
    });
    expect(fullExpense.numeric_value).toBe(84.5);

    // Negative amounts must fail
    expect(() =>
      createRecordSchema.parse({
        type: "money",
        title: "Invalid negative",
        numeric_value: -50,
      })
    ).toThrow();
  });

  it("validates a Journal/Note record with mood 1-5", () => {
    const journal = journalPayloadSchema.parse({
      mood: 5,
      body: "Shipped the whole feature today!",
    });
    expect(journal.mood).toBe(5);

    // Mood outside 1-5 must fail
    expect(() =>
      journalPayloadSchema.parse({
        mood: 7 as any,
      })
    ).toThrow();
  });

  it("handles category_id gracefully (UUID, empty string, or legacy slug)", () => {
    // Valid UUID
    const rec1 = createRecordSchema.parse({
      type: "task",
      title: "Test with UUID",
      category_id: "a0000000-0000-0000-0000-000000000001",
    });
    expect(rec1.category_id).toBe("a0000000-0000-0000-0000-000000000001");

    // Empty string coerces to null without throwing
    const rec2 = createRecordSchema.parse({
      type: "task",
      title: "Test with empty string",
      category_id: "",
    });
    expect(rec2.category_id).toBeNull();

    // Legacy slug coerces to null without throwing invalid_string error
    const rec3 = createRecordSchema.parse({
      type: "task",
      title: "Test with legacy slug",
      category_id: "cat-work",
    });
    expect(rec3.category_id).toBeNull();

    // Null or undefined
    const rec4 = createRecordSchema.parse({
      type: "task",
      title: "Test with null",
      category_id: null,
    });
    expect(rec4.category_id).toBeNull();
  });
});

describe("Category and Profile Validations", () => {
  it("validates category creation with hex color", () => {
    const validCat = categorySchema.parse({
      type: "money",
      name: "Investments",
      color: "#22c55e",
      is_archived: false,
    });
    expect(validCat.name).toBe("Investments");

    // Invalid hex color should fail
    expect(() =>
      categorySchema.parse({
        type: "money",
        name: "Bad Color",
        color: "blue",
      })
    ).toThrow();
  });

  it("validates profile preferences", () => {
    const profile = profileUpdateSchema.parse({
      timezone: "America/New_York",
      week_start_day: 1,
      currency: "usd",
      email_digest_weekly: true,
      email_digest_monthly: false,
    });
    expect(profile.currency).toBe("USD");
    expect(profile.week_start_day).toBe(1);
  });
});
