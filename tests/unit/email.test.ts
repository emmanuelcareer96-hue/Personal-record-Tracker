import { describe, it, expect } from "vitest";
import { generateDigestHtml } from "@/lib/email/templates/digest";
import { sendEmail } from "@/lib/email/resend";
import { DayMetrics } from "@/types/records";

describe("Email Digest Generator & Resend Integration", () => {
  const sampleMetrics: DayMetrics = {
    tasks: {
      total: 10,
      completed: 8,
      doing: 1,
      todo: 1,
      completion_rate: 80,
      by_priority: { high: 2, medium: 4, low: 2 },
    },
    habits: {
      total_logged: 5,
      completed_count: 5,
    },
    time: {
      total_minutes: 360,
      total_hours: 6.0,
      by_category: { Coding: 240, Reading: 120 },
    },
    money: {
      income: 1500,
      expense: 300,
      net: 1200,
      by_category: { Software: 300 },
    },
    journal: {
      count: 2,
      average_mood: 4.5,
    },
  };

  it("renders weekly digest HTML with formatted KPI values", () => {
    const html = generateDigestHtml({
      periodType: "week",
      periodStart: "2026-10-26",
      periodEnd: "2026-11-01",
      metrics: sampleMetrics,
      currency: "USD",
      dashboardUrl: "https://my-records.app",
    });

    expect(html).toContain("Weekly Summary");
    expect(html).toContain("2026-10-26 &mdash; 2026-11-01");
    // Tasks
    expect(html).toContain("8");
    expect(html).toContain("80% completed");
    // Hours
    expect(html).toContain("6.0h");
    expect(html).toContain("360 total minutes");
    // Habits
    expect(html).toContain("5");
    // Money
    expect(html).toContain("+1200.00 USD");
    // Category Breakdown
    expect(html).toContain("Coding");
    expect(html).toContain("4.0 hrs (240m)");
    // Dashboard Link
    expect(html).toContain('href="https://my-records.app/week"');
  });

  it("renders monthly digest HTML with month-appropriate labels", () => {
    const html = generateDigestHtml({
      periodType: "month",
      periodStart: "2026-10-01",
      periodEnd: "2026-10-31",
      metrics: sampleMetrics,
      currency: "EUR",
      dashboardUrl: "https://my-records.app",
    });

    expect(html).toContain("Monthly Summary");
    expect(html).toContain("2026-10-01 &mdash; 2026-10-31");
    expect(html).toContain("+1200.00 EUR");
    expect(html).toContain('href="https://my-records.app/month"');
  });

  it("gracefully renders zero-activity metrics without crashing or NaN", () => {
    const zeroMetrics: DayMetrics = {
      tasks: { total: 0, completed: 0, doing: 0, todo: 0, completion_rate: 0, by_priority: { high: 0, medium: 0, low: 0 } },
      habits: { total_logged: 0, completed_count: 0 },
      time: { total_minutes: 0, total_hours: 0, by_category: {} },
      money: { income: 0, expense: 0, net: 0, by_category: {} },
      journal: { count: 0, average_mood: null },
    };

    const html = generateDigestHtml({
      periodType: "week",
      periodStart: "2026-11-02",
      periodEnd: "2026-11-08",
      metrics: zeroMetrics,
      currency: "USD",
    });

    expect(html).toContain("0");
    expect(html).toContain("0.0h");
    expect(html).not.toContain("NaN");
    expect(html).not.toContain("undefined");
  });

  it("falls back to simulation mode when RESEND_API_KEY is unset or dummy", async () => {
    const result = await sendEmail({
      to: "tester@example.com",
      subject: "Test Digest",
      html: "<p>Hello</p>",
    });

    expect(result.success).toBe(true);
    expect(result.simulated).toBe(true);
    expect(result.id).toBeDefined();
  });
});
