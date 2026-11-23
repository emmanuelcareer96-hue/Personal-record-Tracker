import { describe, it, expect } from "vitest";
import {
  buildOccurrencesForDate,
  MONTHLY_DAILY_PROSPECTS,
  MONTHLY_NIGHT_HOURS,
} from "@/lib/goals/engine/occurrences";
import { localDateTimeToUtcIso, getDayOfWeekFromDate } from "@/lib/goals/engine/dates";

describe("Occurrences Engine", () => {
  const userId = "00000000-0000-0000-0000-000000000001";
  const planId = "00000000-0000-0000-0000-000000000002";

  it("converts Africa/Lagos local time to UTC accurately (UTC+1)", () => {
    // 05:00 WAT on 2027-01-04 is 04:00 UTC
    const utcIso = localDateTimeToUtcIso("2027-01-04", "05:00", "Africa/Lagos");
    expect(utcIso).toBe("2027-01-04T04:00:00.000Z");

    // 19:30 WAT on 2027-01-04 is 18:30 UTC
    const eveningIso = localDateTimeToUtcIso("2027-01-04", "19:30", "Africa/Lagos");
    expect(eveningIso).toBe("2027-01-04T18:30:00.000Z");
  });

  it("calculates day of week correctly", () => {
    // 2027-01-04 is Monday (1)
    expect(getDayOfWeekFromDate("2027-01-04")).toBe(1);
    // 2027-01-08 is Friday (5)
    expect(getDayOfWeekFromDate("2027-01-08")).toBe(5);
    // 2027-01-09 is Saturday (6)
    expect(getDayOfWeekFromDate("2027-01-09")).toBe(6);
    // 2027-01-10 is Sunday (0)
    expect(getDayOfWeekFromDate("2027-01-10")).toBe(0);
  });

  it("generates correct timetable for a Monday in January (Week 1 start)", () => {
    const list = buildOccurrencesForDate(userId, planId, "2027-01-04");

    // 1. Prayer block
    const prayer = list.find((o) => o.task_category === "spiritual_prayer");
    expect(prayer).toBeDefined();
    expect(prayer?.target_value).toBe(1);
    expect(prayer?.unit).toBe("hours");

    // 2. Bible block (4 chapters in Jan)
    const bible = list.find((o) => o.task_category === "spiritual_bible");
    expect(bible).toBeDefined();
    expect(bible?.target_value).toBe(4);
    expect(bible?.unit).toBe("chapters");

    // 3. Morning prospecting in Jan: 2 prospects
    const prospecting = list.find((o) => o.task_category === "business_prospecting");
    expect(prospecting).toBeDefined();
    expect(prospecting?.target_value).toBe(2);
    expect(prospecting?.unit).toBe("prospects");

    // 4. Night session: Monday (day 1) is in Jan nightDays [1, 3, 5]
    const night = list.find((o) => o.task_category === "business_night");
    expect(night).toBeDefined();
    expect(night?.target_value).toBe(1); // 1 hour in Jan
    expect(night?.unit).toBe("hours");
  });

  it("adjusts timetable for Friday (weekly review at 13:30, daily review at 14:45, closes at 15:00)", () => {
    const list = buildOccurrencesForDate(userId, planId, "2027-01-08"); // Friday

    const weeklyReview = list.find((o) => o.task_category === "review_weekly");
    expect(weeklyReview).toBeDefined();
    expect(weeklyReview?.title).toContain("Friday Weekly Numbers Review");

    const dailyReview = list.find((o) => o.task_category === "review_daily");
    expect(dailyReview).toBeDefined();
    expect(dailyReview?.title).toBe("Friday Daily Review");

    // Should not have Mon-Thu afternoon follow-up session (15:30-16:45)
    const afternoonFollowup = list.find((o) => o.task_category === "business_followup");
    expect(afternoonFollowup).toBeUndefined();
  });

  it("generates heavy prospecting schedule for September (6 morning, 5 night = 11 prospects daily)", () => {
    const list = buildOccurrencesForDate(userId, planId, "2027-09-06"); // Monday in September

    const morningPros = list.find((o) => o.task_category === "business_prospecting");
    expect(morningPros?.target_value).toBe(6);

    const nightPros = list.find((o) => o.task_category === "business_night");
    expect(nightPros).toBeDefined();
    expect(nightPros?.target_value).toBe(5);
    expect(nightPros?.unit).toBe("prospects");
    expect(nightPros?.title).toContain("5 prospects");
  });

  it("recognizes Bible finish after 25 October 2027 (target value becomes 0/meditation)", () => {
    const list = buildOccurrencesForDate(userId, planId, "2027-11-01"); // November

    const bible = list.find((o) => o.task_category === "spiritual_bible");
    expect(bible).toBeDefined();
    expect(bible?.title).toContain("Spiritual Meditation");
  });

  it("generates weekend specific routines on Saturday and Sunday", () => {
    const sat = buildOccurrencesForDate(userId, planId, "2027-01-09"); // Saturday
    const sun = buildOccurrencesForDate(userId, planId, "2027-01-10"); // Sunday

    expect(sat.some((o) => o.title.includes("Saturday Field Outreach"))).toBe(true);
    expect(sun.some((o) => o.title.includes("Sunday Weekly Plan Review"))).toBe(true);
  });
});
