import { describe, it, expect } from "vitest";
import { computeInsightsFromOccurrences } from "@/lib/goals/engine/insights";
import { buildCustomPlanTemplate } from "@/lib/goals/engine/custom-builder";

describe("Insights Engine & Commercial Plan Builder (Milestone 9)", () => {
  it("computes daily heatmap cells, current streak, and longest streak at 70% threshold", () => {
    const sampleOccurrences = [
      // Day 1: 4/4 = 100% (streak = 1)
      { date: "2027-01-04", start_at: "2027-01-04T04:00:00.000Z", status: "done" },
      { date: "2027-01-04", start_at: "2027-01-04T09:00:00.000Z", status: "done" },
      { date: "2027-01-04", start_at: "2027-01-04T13:00:00.000Z", status: "done" },
      { date: "2027-01-04", start_at: "2027-01-04T19:00:00.000Z", status: "done" },

      // Day 2: 3/4 = 75% (streak = 2)
      { date: "2027-01-05", start_at: "2027-01-05T04:00:00.000Z", status: "done" },
      { date: "2027-01-05", start_at: "2027-01-05T09:00:00.000Z", status: "done" },
      { date: "2027-01-05", start_at: "2027-01-05T13:00:00.000Z", status: "done" },
      { date: "2027-01-05", start_at: "2027-01-05T19:00:00.000Z", status: "pending" },

      // Day 3: 1/4 = 25% (breaks streak -> longest = 2, current = 0)
      { date: "2027-01-06", start_at: "2027-01-06T04:00:00.000Z", status: "done" },
      { date: "2027-01-06", start_at: "2027-01-06T09:00:00.000Z", status: "missed" },
      { date: "2027-01-06", start_at: "2027-01-06T13:00:00.000Z", status: "missed" },
      { date: "2027-01-06", start_at: "2027-01-06T19:00:00.000Z", status: "missed" },

      // Day 4: 4/4 = 100% (current = 1, longest = 2)
      { date: "2027-01-07", start_at: "2027-01-07T04:00:00.000Z", status: "done" },
    ];

    const summary = computeInsightsFromOccurrences(sampleOccurrences, "Africa/Lagos");

    expect(summary.totalDaysTracked).toBe(4);
    expect(summary.longestStreakDays).toBe(2);
    expect(summary.currentStreakDays).toBe(1);
    expect(summary.heatmap).toHaveLength(4);
    expect(summary.heatmap[0].level).toBe(4);
    expect(summary.heatmap[2].level).toBe(1);

    // Morning (04:00 UTC = 05:00 WAT, 09:00 UTC = 10:00 WAT): 6 done out of 7 total
    const morning = summary.timeOfDay.find((b) => b.bucket.startsWith("Morning"));
    expect(morning?.completed).toBe(6);
    expect(morning?.total).toBe(7);
  });

  it("compiles a custom subscriber input into a valid PlanTemplateDefinition", () => {
    const template = buildCustomPlanTemplate({
      slug: "custom-2028-test",
      title: "2028 Agency Expansion",
      vision: "Grow agency revenue to $120,000 cleanly.",
      year: 2028,
      ownerName: "Jane Subscriber",
      areaKey: "financial",
      keyResults: [
        { title: "Monthly Recurring Clients", unit: "clients", targetTotal: 120 },
      ],
      milestones: [
        {
          targetDate: "2028-12-31",
          rankCode: "EXEC",
          rankName: "Executive Agency",
          mainAchievement: "120 clients onboarded",
        },
      ],
    });

    expect(template.startDate).toBe("2028-01-01");
    expect(template.endDate).toBe("2028-12-31");
    expect(template.areas).toHaveLength(1);
    expect(template.areas[0].key).toBe("financial");
    expect(template.areas[0].objectives[0].keyResults[0].targetTotal).toBe(120);
    expect(template.milestones[0].rankCode).toBe("EXEC");
  });
});
