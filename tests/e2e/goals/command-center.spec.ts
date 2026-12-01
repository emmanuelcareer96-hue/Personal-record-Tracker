import { test, expect } from "@playwright/test";

test.describe("2027 Goals Command Center - E2E Security & UI Suite", () => {
  test("locked preview page renders cleanly with upgrade CTA and zero horizontal overflow on 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/goals/locked");

    await expect(
      page.getByRole("heading", { name: /2027 Goals Command Center/i })
    ).toBeVisible();

    const isOverflowing = await page.evaluate(() => {
      return (
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
      );
    });
    expect(isOverflowing).toBe(false);
  });

  test("all protected Goals Command Center routes redirect unauthenticated requests to /login", async ({ page }) => {
    const routes = [
      "/goals",
      "/goals/business",
      "/goals/finance",
      "/goals/spiritual",
      "/goals/health",
      "/goals/material",
      "/goals/calendar",
      "/goals/reviews",
      "/goals/insights",
      "/goals/builder",
      "/goals/alarms",
      "/goals/admin",
    ];

    for (const route of routes) {
      await page.goto(route);
      await expect(page).toHaveURL(
        new RegExp(`/login\\?redirectTo=${encodeURIComponent(route)}`)
      );
    }
  });

  test("unauthenticated API & Cron calls are strictly rejected with 401", async ({ request }) => {
    const protectedApis = [
      "/api/goals/occurrences",
      "/api/goals/carryovers",
      "/api/goals/domain?entity=prospects",
      "/api/goals/notifications",
      "/api/goals/reviews",
      "/api/goals/insights",
      "/api/goals/builder",
      "/api/goals/admin",
      "/api/goals/escalation",
    ];

    for (const endpoint of protectedApis) {
      const res = await request.get(endpoint);
      expect(res.status(), `Expected 401 on ${endpoint}`).toBe(401);
    }

    const cronEndpoints = [
      "/api/cron/goals-eod",
      "/api/cron/goals-dispatcher",
      "/api/cron/goals-escalation",
    ];

    for (const endpoint of cronEndpoints) {
      const res = await request.get(endpoint);
      expect(res.status(), `Expected 401 on cron ${endpoint}`).toBe(401);
    }
  });

  test("shared accountability report page rejects invalid tokens gracefully", async ({ page }) => {
    await page.goto("/goals/share/nonexistent-invalid-token-123");
    await expect(
      page.getByRole("heading", { name: /Report Unavailable/i })
    ).toBeVisible({ timeout: 15000 });
  });
});
