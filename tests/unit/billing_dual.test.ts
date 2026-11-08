import { describe, it, expect } from "vitest";
import { StripeBillingService } from "@/lib/billing/stripe";
import { LemonSqueezyBillingService } from "@/lib/billing/lemonsqueezy";
import crypto from "crypto";

describe("Dual Billing Engine (Stripe + Lemon Squeezy)", () => {
  describe("Stripe Service", () => {
    const stripe = new StripeBillingService();

    it("generates checkout session in development simulation mode", async () => {
      const res = await stripe.createCheckoutSession({
        userId: "user_123",
        userEmail: "test@example.com",
        planId: "founder_annual",
        successUrl: "https://example.com/success",
        cancelUrl: "https://example.com/cancel",
      });

      expect(res.provider).toBe("stripe");
      expect(res.checkoutUrl).toContain("https://example.com/success");
      expect(res.sessionId).toContain("cs_test_");
    });

    it("validates Stripe webhook signatures correctly", () => {
      const secret = "whsec_test_secret_1234567890";
      const payload = JSON.stringify({ type: "checkout.session.completed" });
      const timestamp = Math.floor(Date.now() / 1000).toString();

      const validSig = crypto
        .createHmac("sha256", secret)
        .update(`${timestamp}.${payload}`)
        .digest("hex");

      const header = `t=${timestamp},v1=${validSig}`;
      expect(stripe.verifyWebhookSignature(payload, header, secret)).toBe(true);

      const invalidHeader = `t=${timestamp},v1=deadbeefdeadbeef`;
      expect(stripe.verifyWebhookSignature(payload, invalidHeader, secret)).toBe(false);
    });
  });

  describe("Lemon Squeezy Service", () => {
    const lemon = new LemonSqueezyBillingService();

    it("generates checkout session in development simulation mode", async () => {
      const res = await lemon.createCheckoutSession({
        userId: "user_123",
        userEmail: "test@example.com",
        planId: "solo_monthly",
        successUrl: "https://example.com/success",
        cancelUrl: "https://example.com/cancel",
      });

      expect(res.provider).toBe("lemonsqueezy");
      expect(res.checkoutUrl).toContain("https://example.com/success");
      expect(res.sessionId).toContain("ls_test_");
    });

    it("validates Lemon Squeezy HMAC-SHA256 signature correctly", () => {
      const secret = "lemon_whsec_secret_abcdef";
      const payload = JSON.stringify({ meta: { event_name: "subscription_created" } });

      const signature = crypto
        .createHmac("sha256", secret)
        .update(payload)
        .digest("hex");

      expect(lemon.verifyWebhookSignature(payload, signature, secret)).toBe(true);
      expect(lemon.verifyWebhookSignature(payload, "invalid_signature", secret)).toBe(false);
    });
  });
});
