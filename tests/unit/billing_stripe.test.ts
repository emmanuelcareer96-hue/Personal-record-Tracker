import { describe, it, expect } from "vitest";
import { StripeBillingService } from "@/lib/billing/stripe";
import crypto from "crypto";

describe("Stripe Billing Engine", () => {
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

  it("validates Stripe webhook signatures correctly using timingSafeEqual", () => {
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

  it("rejects malformed signature headers safely without crashing", () => {
    const secret = "whsec_test_secret_1234567890";
    const payload = JSON.stringify({ type: "checkout.session.completed" });

    expect(stripe.verifyWebhookSignature(payload, "", secret)).toBe(false);
    expect(stripe.verifyWebhookSignature(payload, "malformed_header", secret)).toBe(false);
    expect(stripe.verifyWebhookSignature(payload, "t=123", secret)).toBe(false);
  });
});
