import { describe, it, expect } from "vitest";
import { parseNaturalLanguageHeuristic, parseNaturalLanguageRecords } from "@/lib/ai/quick-add-parser";

describe("AI Natural Language Quick-Add Parser", () => {
  it("parses single money expense clause accurately", () => {
    const records = parseNaturalLanguageHeuristic("Spent $18.50 on healthy lunch", "2026-11-08T12:00:00Z");
    expect(records.length).toBe(1);
    expect(records[0].type).toBe("money");
    expect(records[0].numeric_value).toBe(18.5);
    expect(records[0].unit).toBe("$");
    expect(records[0].category_name).toBe("Food & Dining");
  });

  it("parses single time tracking clause in minutes accurately into hours", () => {
    const records = parseNaturalLanguageHeuristic("45 min run in the park", "2026-11-08T12:00:00Z");
    expect(records.length).toBe(1);
    // When "min run" is present, it identifies duration in hours or habit
    expect(records[0].numeric_value).toBe(0.75);
    expect(records[0].type).toBe("time");
  });

  it("parses habits with quantities accurately", () => {
    const records = parseNaturalLanguageHeuristic("did 50 pushups", "2026-11-08T12:00:00Z");
    expect(records.length).toBe(1);
    expect(records[0].type).toBe("habit");
    expect(records[0].numeric_value).toBe(50);
    expect(records[0].unit).toBe("pushups");
    expect(records[0].category_name).toBe("Fitness");
  });

  it("parses multi-item compound sentence into separate records", () => {
    const text = "Worked 3h on API, spent $14 on lunch, and finished code review";
    const records = parseNaturalLanguageHeuristic(text, "2026-11-08T12:00:00Z");
    
    expect(records.length).toBe(3);
    
    const timeRec = records.find((r) => r.type === "time");
    expect(timeRec).toBeDefined();
    expect(timeRec?.numeric_value).toBe(3);

    const moneyRec = records.find((r) => r.type === "money");
    expect(moneyRec).toBeDefined();
    expect(moneyRec?.numeric_value).toBe(14);

    const taskRec = records.find((r) => r.type === "task");
    expect(taskRec).toBeDefined();
    expect(taskRec?.title.toLowerCase()).toContain("review");
  });

  it("handles relative date 'yesterday' correctly", () => {
    const records = parseNaturalLanguageHeuristic("yesterday spent $45 on groceries", "2026-11-08T12:00:00Z");
    expect(records.length).toBe(1);
    expect(records[0].type).toBe("money");
    expect(records[0].occurred_at.slice(0, 10)).toBe("2026-11-07");
  });

  it("parseNaturalLanguageRecords returns heuristic fallback when GEMINI_API_KEY is not set", async () => {
    const res = await parseNaturalLanguageRecords("read 30 pages of book", "2026-11-08T12:00:00Z");
    expect(res.source).toBe("heuristic");
    expect(res.records.length).toBeGreaterThan(0);
    expect(res.records[0].numeric_value).toBe(30);
  });
});
