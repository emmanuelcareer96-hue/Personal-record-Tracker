import { describe, it, expect } from "vitest";
import { generate52WeekTracker, getWeeklyProspectingTarget } from "@/lib/goals/engine/52-week";

describe("Milestone 2: 52-Week Prospecting Tracker (Section 4.4 Reference Targets)", () => {
  const weeks = generate52WeekTracker(2027);

  it("generates exactly 52 weeks", () => {
    expect(weeks).toHaveLength(52);
  });

  it("starts Week 1 on Monday 4 January 2027", () => {
    expect(weeks[0].weekNumber).toBe(1);
    expect(weeks[0].startDate).toBe("2027-01-04");
    expect(weeks[0].endDate).toBe("2027-01-10");
  });

  it("spans Week 52 into 2028 (27 Dec 2027 – 2 Jan 2028)", () => {
    const w52 = weeks[51];
    expect(w52.weekNumber).toBe(52);
    expect(w52.startDate).toBe("2027-12-27");
    expect(w52.endDate).toBe("2028-01-02");
    expect(w52.targetProspects).toBe(77);
  });

  it("matches reference values for Weeks 1-8 (14/wk)", () => {
    for (let w = 1; w <= 8; w++) {
      expect(weeks[w - 1].targetProspects).toBe(14);
    }
  });

  it("matches reference values for Weeks 9-13 (28/wk)", () => {
    for (let w = 9; w <= 13; w++) {
      expect(weeks[w - 1].targetProspects).toBe(28);
    }
    // Verify week 13 spans into April
    expect(weeks[12].startDate).toBe("2027-03-29");
    expect(weeks[12].endDate).toBe("2027-04-04");
  });

  it("matches reference values for Weeks 14-30 (42/wk)", () => {
    for (let w = 14; w <= 30; w++) {
      expect(weeks[w - 1].targetProspects).toBe(42);
    }
  });

  it("matches reference values for Weeks 31-35 (56/wk)", () => {
    for (let w = 31; w <= 35; w++) {
      expect(weeks[w - 1].targetProspects).toBe(56);
    }
  });

  it("matches reference values for Weeks 36-39 (77/wk)", () => {
    for (let w = 36; w <= 39; w++) {
      expect(weeks[w - 1].targetProspects).toBe(77);
    }
  });

  it("matches reference values for Weeks 40-43 (63/wk)", () => {
    for (let w = 40; w <= 43; w++) {
      expect(weeks[w - 1].targetProspects).toBe(63);
    }
  });

  it("matches reference values for Weeks 44-48 (56/wk)", () => {
    for (let w = 44; w <= 48; w++) {
      expect(weeks[w - 1].targetProspects).toBe(56);
    }
  });

  it("matches reference values for Weeks 49-52 (77/wk)", () => {
    for (let w = 49; w <= 52; w++) {
      expect(weeks[w - 1].targetProspects).toBe(77);
    }
  });

  it("correctly assigns quarters across all 52 weeks", () => {
    expect(weeks[0].quarter).toBe(1); // W1
    expect(weeks[12].quarter).toBe(1); // W13
    expect(weeks[13].quarter).toBe(2); // W14
    expect(weeks[25].quarter).toBe(2); // W26
    expect(weeks[26].quarter).toBe(3); // W27
    expect(weeks[38].quarter).toBe(3); // W39
    expect(weeks[39].quarter).toBe(4); // W40
    expect(weeks[51].quarter).toBe(4); // W52
  });
});
