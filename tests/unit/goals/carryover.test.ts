import { describe, it, expect } from "vitest";
import {
  classifyGoalType,
  computeCumulativeNextTarget,
  isSnowballRisk,
} from "@/lib/goals/engine/carryover";
import {
  evaluateProspectingWeeklyPacing,
  evaluateBurnoutRisk,
  evaluateLaggingTeam,
} from "@/lib/goals/engine/risk-rules";

describe("Strict Carry-Over Engine", () => {
  it("classifies task categories into the 4 strict goal types accurately", () => {
    // 1. Cumulative quantity
    expect(classifyGoalType("business_prospecting", "prospects")).toBe("cumulative_quantity");
    expect(classifyGoalType("spiritual_bible", "chapters")).toBe("cumulative_quantity");
    expect(classifyGoalType("growth_reading", "pages")).toBe("cumulative_quantity");

    // 2. Time-slot tasks
    expect(classifyGoalType("spiritual_prayer", "hours")).toBe("time_slot");
    expect(classifyGoalType("business_training", "session")).toBe("time_slot");
    expect(classifyGoalType("business_planning", "session")).toBe("time_slot");
    expect(classifyGoalType("business_night", "hours")).toBe("time_slot");

    // 3. Binary habits
    expect(classifyGoalType("business_routine", "routine")).toBe("binary_habit");
    expect(classifyGoalType("health_exercise", "routine")).toBe("binary_habit");
    expect(classifyGoalType("health_nutrition", "routine")).toBe("binary_habit");
  });

  it("calculates cumulative next day target: T_today = base_target + carried_shortfall", () => {
    // If Jan base is 2 prospects, and 1 prospect was missed yesterday:
    const result = computeCumulativeNextTarget(2, 1);
    expect(result.baseTarget).toBe(2);
    expect(result.carriedShortfall).toBe(1);
    expect(result.totalTarget).toBe(3);

    // If zero shortfall, target remains base
    const full = computeCumulativeNextTarget(6, 0);
    expect(full.totalTarget).toBe(6);
  });

  it("triggers snowball risk when consecutive days >= 5", () => {
    expect(isSnowballRisk(1)).toBe(false);
    expect(isSnowballRisk(4)).toBe(false);
    expect(isSnowballRisk(5)).toBe(true);
    expect(isSnowballRisk(7)).toBe(true);
  });
});

describe("Risk Rules Automation", () => {
  it("triggers +20% catch-up multiplier when mid-week pacing is behind (< 80%)", () => {
    // Weekly target = 14 prospects (Jan week)
    // On Wednesday (day 3), expected pace = (14/7)*3 = 6 prospects
    // If actual completed is only 2 (< 80% of 6 = 4.8):
    const pacing = evaluateProspectingWeeklyPacing(14, 2, 3);

    expect(pacing.isBehind).toBe(true);
    expect(pacing.percentBoost).toBe(20);
    // Remaining shortfall = 12 across 5 days (Wed, Thu, Fri, Sat, Sun)
    // Base required = 12/5 = 2.4 -> with 20% boost = 2.88 -> rounded up to 3
    expect(pacing.recommendedDailyTarget).toBeGreaterThanOrEqual(3);
  });

  it("does not trigger +20% boost when pacing is on track", () => {
    // Weekly target = 14. On day 3, user has completed 6 prospects:
    const pacing = evaluateProspectingWeeklyPacing(14, 6, 3);

    expect(pacing.isBehind).toBe(false);
    expect(pacing.percentBoost).toBe(0);
  });

  it("triggers Burnout Recovery Protocol when 3 consecutive days >= 14 hours", () => {
    const normalHours = [8, 10, 11];
    expect(evaluateBurnoutRisk(normalHours).triggered).toBe(false);

    const exhaustingHours = [14.5, 15, 14];
    const burnout = evaluateBurnoutRisk(exhaustingHours);
    expect(burnout.triggered).toBe(true);
    expect(burnout.warningMessage).toContain("Burnout Protocol Activated");
    expect(burnout.averageHours).toBeCloseTo(14.5, 1);
  });

  it("flags team as lagging when inactive for 30 or more days", () => {
    const recentActivity = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
    expect(evaluateLaggingTeam(recentActivity).isLagging).toBe(false);

    const inactiveActivity = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString();
    const lagging = evaluateLaggingTeam(inactiveActivity);
    expect(lagging.isLagging).toBe(true);
    expect(lagging.daysSinceLastActivity).toBe(35);
  });
});
