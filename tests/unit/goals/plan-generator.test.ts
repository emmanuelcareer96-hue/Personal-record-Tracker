import { describe, it, expect } from "vitest";
import { EMMANUEL_2027_TEMPLATE } from "@/lib/goals/templates/emmanuel-2027";

describe("Milestone 2: 2027 Master Plan Template Mathematical Consistency", () => {
  it("verifies team targets total 41 teams = 738 downlines for the year", () => {
    const businessArea = EMMANUEL_2027_TEMPLATE.areas.find((a) => a.key === "business");
    expect(businessArea).toBeDefined();

    const teamsKr = businessArea!.objectives[0].keyResults.find((kr) => kr.slug === "teams_added");
    expect(teamsKr).toBeDefined();

    const monthlyTeams = teamsKr!.statedMonthlyValues;
    expect(monthlyTeams).toHaveLength(12);

    const sumTeams = monthlyTeams.reduce((a, b) => a + b, 0);
    expect(sumTeams).toBe(41); // 1+1+2+3+3+3+3+4+6+5+4+6 = 41
    expect(teamsKr!.targetTotal).toBe(41);

    const downlinesKr = businessArea!.objectives[0].keyResults.find((kr) => kr.slug === "downlines_added");
    expect(downlinesKr).toBeDefined();
    const sumDownlines = downlinesKr!.statedMonthlyValues.reduce((a, b) => a + b, 0);
    expect(sumDownlines).toBe(738); // 41 * 18 = 738
    expect(downlinesKr!.targetTotal).toBe(738);
  });

  it("verifies prospecting target equals 2,214 people for the year", () => {
    const businessArea = EMMANUEL_2027_TEMPLATE.areas.find((a) => a.key === "business");
    const prospectKr = businessArea!.objectives[0].keyResults.find((kr) => kr.slug === "people_prospected");
    expect(prospectKr).toBeDefined();

    const monthlyProspects = prospectKr!.statedMonthlyValues;
    expect(monthlyProspects).toEqual([54, 54, 108, 162, 162, 162, 162, 216, 324, 270, 216, 324]);

    const sumProspects = monthlyProspects.reduce((a, b) => a + b, 0);
    expect(sumProspects).toBe(2214);
    expect(prospectKr!.targetTotal).toBe(2214);
  });

  it("verifies income target totals $70,500 and savings target totals $7,050", () => {
    const financeArea = EMMANUEL_2027_TEMPLATE.areas.find((a) => a.key === "financial");
    expect(financeArea).toBeDefined();

    const incomeKr = financeArea!.objectives[0].keyResults.find((kr) => kr.slug === "income_earned");
    expect(incomeKr).toBeDefined();

    const monthlyIncome = incomeKr!.statedMonthlyValues;
    expect(monthlyIncome).toEqual([2000, 2000, 2500, 4000, 4000, 4000, 5000, 7000, 10000, 10000, 10000, 10000]);

    const sumIncome = monthlyIncome.reduce((a, b) => a + b, 0);
    expect(sumIncome).toBe(70500);
    expect(incomeKr!.targetTotal).toBe(70500);

    const savingsKr = financeArea!.objectives[0].keyResults.find((kr) => kr.slug === "savings_saved");
    expect(savingsKr).toBeDefined();
    const sumSavings = savingsKr!.statedMonthlyValues.reduce((a, b) => a + b, 0);
    expect(sumSavings).toBe(7050);
  });

  it("verifies spiritual targets: 1,189 Bible chapters and 365 prayer hours", () => {
    const spiritualArea = EMMANUEL_2027_TEMPLATE.areas.find((a) => a.key === "spiritual");
    expect(spiritualArea).toBeDefined();

    const bibleKr = spiritualArea!.objectives[0].keyResults.find((kr) => kr.slug === "bible_chapters");
    expect(bibleKr).toBeDefined();

    const monthlyChapters = bibleKr!.statedMonthlyValues;
    // Jan: 124, Feb: 112, Mar: 124, Apr: 120, May: 124, Jun: 120, Jul: 124, Aug: 124, Sep: 120, Oct: 97
    expect(monthlyChapters).toEqual([124, 112, 124, 120, 124, 120, 124, 124, 120, 97, 0, 0]);

    const sumChapters = monthlyChapters.reduce((a, b) => a + b, 0);
    expect(sumChapters).toBe(1189);
    expect(bibleKr!.targetTotal).toBe(1189);

    const prayerKr = spiritualArea!.objectives[0].keyResults.find((kr) => kr.slug === "prayer_hours");
    expect(prayerKr).toBeDefined();

    const monthlyPrayer = prayerKr!.statedMonthlyValues;
    expect(monthlyPrayer).toEqual([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
    const sumPrayer = monthlyPrayer.reduce((a, b) => a + b, 0);
    expect(sumPrayer).toBe(365);
    expect(prayerKr!.targetTotal).toBe(365);
  });

  it("contains all 12 rank milestones with correct end-of-month deadlines", () => {
    const milestones = EMMANUEL_2027_TEMPLATE.milestones;
    expect(milestones).toHaveLength(12);

    expect(milestones[0].rankCode).toBe("FD");
    expect(milestones[0].targetDate).toBe("2027-01-31");

    expect(milestones[1].rankCode).toBe("CD");
    expect(milestones[1].targetDate).toBe("2027-02-28");

    expect(milestones[2].rankCode).toBe("M");
    expect(milestones[2].targetDate).toBe("2027-03-31");

    expect(milestones[7].rankCode).toBe("EM");
    expect(milestones[7].targetDate).toBe("2027-08-31");

    expect(milestones[8].rankCode).toBe("D");
    expect(milestones[8].targetDate).toBe("2027-09-30");

    expect(milestones[11].rankCode).toBe("Em.D");
    expect(milestones[11].targetDate).toBe("2027-12-31");
  });

  it("contains all 8 material goals and November 2027 event plan", () => {
    expect(EMMANUEL_2027_TEMPLATE.materialGoals).toHaveLength(8);
    expect(EMMANUEL_2027_TEMPLATE.eventPlan.theme).toBe("Shaping the Future of Young Minds");
    expect(EMMANUEL_2027_TEMPLATE.eventPlan.timeline).toHaveLength(5);
  });
});
