import { describe, it, expect } from "vitest";
import {
  BIBLE_OLD_TESTAMENT_BOOKS,
  BIBLE_NEW_TESTAMENT_BOOKS,
  TOTAL_BIBLE_CHAPTERS,
  ANNUAL_INCOME_TARGET_USD,
  ANNUAL_TEAMS_TARGET,
  ANNUAL_DOWNLINES_TARGET,
  MONTHLY_INCOME_TARGETS,
  MONTHLY_TEAM_ADDITIONS,
  calculateIncomeStats,
  calculateBibleForecast,
  calculateTeamProgress,
} from "@/lib/goals/engine/domain-calculators";

describe("Domain Trackers & Calculators (Milestone 6)", () => {
  it("verifies Bible books sum to exactly 1,189 chapters (39 OT + 27 NT)", () => {
    expect(BIBLE_OLD_TESTAMENT_BOOKS).toHaveLength(39);
    expect(BIBLE_NEW_TESTAMENT_BOOKS).toHaveLength(27);

    const otSum = BIBLE_OLD_TESTAMENT_BOOKS.reduce((a, b) => a + b.chapters, 0);
    const ntSum = BIBLE_NEW_TESTAMENT_BOOKS.reduce((a, b) => a + b.chapters, 0);

    expect(otSum).toBe(929);
    expect(ntSum).toBe(260);
    expect(otSum + ntSum).toBe(TOTAL_BIBLE_CHAPTERS);
  });

  it("forecasts Bible completion on 25 October 2027 at 4 chapters/day from 1 Jan 2027", () => {
    const forecast = calculateBibleForecast(0, 4, "2027-01-01");
    expect(forecast.chaptersRemaining).toBe(1189);
    expect(forecast.daysRemainingAtPace).toBe(298); // ceil(1189 / 4) = 298 days
    expect(forecast.projectedFinishDate).toBe("2027-10-25");
  });

  it("verifies 12-month financial master chart sums to $70,500 and tracks 10% savings", () => {
    const sum = MONTHLY_INCOME_TARGETS.reduce((a, b) => a + b, 0);
    expect(sum).toBe(ANNUAL_INCOME_TARGET_USD);

    const stats = calculateIncomeStats(
      [
        { amount_usd: 1500, savings_allocated_usd: 150 },
        { amount_usd: 500, savings_allocated_usd: 50 },
      ],
      1, // Jan
      31
    );

    expect(stats.totalEarnedUsd).toBe(2000);
    expect(stats.totalSavingsUsd).toBe(200); // 10%
    expect(stats.varianceUsd).toBe(0); // Exactly on $2,000 Jan target
  });

  it("verifies monthly team additions sum to 41 teams (738 downlines)", () => {
    const teamSum = MONTHLY_TEAM_ADDITIONS.reduce((a, b) => a + b, 0);
    expect(teamSum).toBe(ANNUAL_TEAMS_TARGET);
    expect(teamSum * 18).toBe(ANNUAL_DOWNLINES_TARGET);

    const progress = calculateTeamProgress([
      { downlines_count: 18 },
      { downlines_count: 18 },
    ]);
    expect(progress.teamsBuilt).toBe(2);
    expect(progress.teamsRemainingToEmerald).toBe(39);
    expect(progress.totalDownlines).toBe(36);
    expect(progress.downlinesRemaining).toBe(702);
  });
});
