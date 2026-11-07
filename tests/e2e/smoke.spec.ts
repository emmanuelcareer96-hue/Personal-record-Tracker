import { test, expect } from "@playwright/test";

test.describe("Personal Records Tracker - E2E Smoke & Quality Suite", () => {
  test("root route renders landing page with branding and CTAs", async ({ page }) => {
    await page.goto("/");

    // Verify branding and hero text
    await expect(page.getByText("Personal Records").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Log in seconds/i })
    ).toBeVisible();

    // Verify CTA link
    const ctaLink = page.getByRole("link", { name: /Open Daily View/i });
    await expect(ctaLink).toBeVisible();

    // Clicking CTA without session redirects to login with redirectTo=/today
    await ctaLink.click();
    await expect(page).toHaveURL(/\/login\?redirectTo=%2Ftoday/);
  });

  test("login page renders all required form elements and accessible inputs", async ({ page }) => {
    await page.goto("/login");

    // Header
    await expect(
      page.getByRole("heading", { name: "Sign in to your account" })
    ).toBeVisible();

    // Form inputs
    const emailInput = page.getByLabel("Email address");
    const passwordInput = page.getByLabel("Password");
    const submitBtn = page.getByRole("button", { name: "Sign in" });

    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(submitBtn).toBeVisible();

    // Navigation links
    await expect(
      page.getByRole("link", { name: "Forgot password?" })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Create an account" })
    ).toBeVisible();
  });

  test("register page loads with auto-detected timezone and preferences", async ({ page }) => {
    await page.goto("/register");

    await expect(
      page.getByRole("heading", { name: "Create an account" })
    ).toBeVisible();
    await expect(page.getByLabel("Email address")).toBeVisible();
    await expect(page.getByLabel(/Password \(min 6 characters\)/i)).toBeVisible();
    await expect(page.getByLabel("Confirm password")).toBeVisible();
    await expect(page.getByText("Timezone")).toBeVisible();
    await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
  });

  test("forgot password page renders email recovery field", async ({ page }) => {
    await page.goto("/forgot-password");

    await expect(
      page.getByRole("heading", { name: "Reset your password" })
    ).toBeVisible();
    await expect(page.getByLabel("Email address")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Send reset link" })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Back to sign in/i })
    ).toBeVisible();
  });

  test("protected dashboard routes redirect to /login with redirectTo parameter", async ({ page }) => {
    const protectedRoutes = [
      "/today",
      "/week",
      "/month",
      "/records",
      "/settings",
      "/export",
    ];

    for (const route of protectedRoutes) {
      await page.goto(route);
      await expect(page).toHaveURL(
        new RegExp(`/login\\?redirectTo=${encodeURIComponent(route)}`)
      );
    }
  });

  test("375px mobile viewport has zero horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    const pagesToCheck = ["/", "/login", "/register", "/forgot-password"];

    for (const p of pagesToCheck) {
      await page.goto(p);
      const isOverflowing = await page.evaluate(() => {
        return (
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
        );
      });
      expect(isOverflowing).toBe(false);
    }
  });
});
