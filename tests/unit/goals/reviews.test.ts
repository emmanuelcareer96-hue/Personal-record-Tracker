import { describe, it, expect } from "vitest";
import {
  DEFAULT_ACCOUNTABILITY_RECIPIENTS,
  QUARTERLY_AND_ANNUAL_DATES_2027,
  calculateAverageAreaScore,
  isShareTokenValid,
} from "@/lib/goals/engine/reviews";

describe("Review Engine & Accountability Reports (Milestone 7)", () => {
  it("contains the exact 3 accountability recipients with correct roles and cadences", () => {
    expect(DEFAULT_ACCOUNTABILITY_RECIPIENTS).toHaveLength(3);

    const adeleke = DEFAULT_ACCOUNTABILITY_RECIPIENTS.find((r) =>
      r.name.includes("Adeleke")
    );
    expect(adeleke?.role).toBe("sponsor");
    expect(adeleke?.cadence).toBe("weekly_friday");

    const halimah = DEFAULT_ACCOUNTABILITY_RECIPIENTS.find((r) =>
      r.name.includes("Halimah")
    );
    expect(halimah?.role).toBe("upline");
    expect(halimah?.cadence).toBe("weekly_friday");

    const timileyin = DEFAULT_ACCOUNTABILITY_RECIPIENTS.find((r) =>
      r.name.includes("Timileyin")
    );
    expect(timileyin?.role).toBe("upline_director");
    expect(timileyin?.cadence).toBe("monthly_last_day");
  });

  it("defines exact 2027 quarterly (3M, 6M, 9M, 12M) and annual review dates", () => {
    const ends = QUARTERLY_AND_ANNUAL_DATES_2027.map((q) => q.periodEnd);
    expect(ends).toEqual([
      "2027-03-31",
      "2027-06-30",
      "2027-09-30",
      "2027-12-31",
      "2027-12-31",
    ]);
  });

  it("computes overall score out of 10 from the 5 goal areas", () => {
    const avg = calculateAverageAreaScore({
      business: 9,
      financial: 8,
      health: 7,
      spiritual: 10,
      material: 6,
    });
    expect(avg).toBe(8);
  });

  it("enforces owner approval and token expiration on shared accountability reports", () => {
    const now = Date.now();
    const future = new Date(now + 60_000).toISOString();
    const past = new Date(now - 60_000).toISOString();
    const approved = new Date(now - 10_000).toISOString();

    // Unapproved token is invalid even if unexpired
    expect(isShareTokenValid(future, null, now)).toBe(false);
    // Expired token is invalid even if approved
    expect(isShareTokenValid(past, approved, now)).toBe(false);
    // Approved and unexpired token is valid
    expect(isShareTokenValid(future, approved, now)).toBe(true);
  });
});
