import { BillingService, CreateCheckoutParams, CheckoutResult, PLANS } from "./types";
import crypto from "crypto";

export class StripeBillingService implements BillingService {
  private secretKey: string | undefined;

  constructor() {
    this.secretKey = process.env.STRIPE_SECRET_KEY;
  }

  async createCheckoutSession(params: CreateCheckoutParams): Promise<CheckoutResult> {
    const plan = PLANS[params.planId];
    if (!plan) throw new Error(`Invalid plan: ${params.planId}`);

    // If Stripe secret key is present, use official Stripe REST API
    if (this.secretKey && !this.secretKey.startsWith("mock_")) {
      const mode = plan.interval === "lifetime" ? "payment" : "subscription";
      
      const formData = new URLSearchParams();
      formData.append("mode", mode);
      formData.append("success_url", params.successUrl);
      formData.append("cancel_url", params.cancelUrl);
      formData.append("customer_email", params.userEmail);
      formData.append("client_reference_id", params.userId);
      formData.append("metadata[userId]", params.userId);
      formData.append("metadata[planId]", params.planId);
      formData.append("metadata[provider]", "stripe");

      // Line items
      if (plan.stripePriceId && !plan.stripePriceId.startsWith("price_")) {
        formData.append("line_items[0][price]", plan.stripePriceId);
        formData.append("line_items[0][quantity]", "1");
      } else {
        // Ad-hoc line item
        formData.append("line_items[0][price_data][currency]", "usd");
        formData.append("line_items[0][price_data][unit_amount]", (plan.price * 100).toString());
        formData.append("line_items[0][price_data][product_data][name]", `Personal Records Tracker - ${plan.name}`);
        if (mode === "subscription") {
          formData.append("line_items[0][price_data][recurring][interval]", plan.interval);
        }
        formData.append("line_items[0][quantity]", "1");
      }

      const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || "Stripe Checkout session creation failed");
      }

      const session = await res.json();
      return {
        checkoutUrl: session.url,
        sessionId: session.id,
        provider: "stripe",
      };
    }

    // Development / Test simulation mode
    const mockSessionId = `cs_test_${crypto.randomBytes(16).toString("hex")}`;
    const checkoutUrl = `${params.successUrl}?session_id=${mockSessionId}&provider=stripe&plan=${params.planId}&mock=true`;

    return {
      checkoutUrl,
      sessionId: mockSessionId,
      provider: "stripe",
    };
  }

  async createPortalSession(customerId: string, returnUrl: string): Promise<string> {
    if (this.secretKey && !this.secretKey.startsWith("mock_")) {
      const formData = new URLSearchParams();
      formData.append("customer", customerId);
      formData.append("return_url", returnUrl);

      const res = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || "Stripe Customer Portal creation failed");
      }

      const portal = await res.json();
      return portal.url;
    }

    return returnUrl;
  }

  async retrieveCheckoutSession(sessionId: string): Promise<any> {
    if (this.secretKey && !this.secretKey.startsWith("mock_")) {
      const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
        },
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || "Failed to retrieve checkout session");
      }

      return await res.json();
    }

    return null;
  }

  verifyWebhookSignature(payload: string, signatureHeader: string, secret: string): boolean {
    if (!signatureHeader || !secret) return false;

    // Parse Stripe signature header format: t=timestamp,v1=signature
    const parts = signatureHeader.split(",").reduce((acc: Record<string, string>, item) => {
      const [k, v] = item.split("=");
      if (k && v) acc[k.trim()] = v.trim();
      return acc;
    }, {});

    const timestamp = parts["t"];
    const signature = parts["v1"];
    if (!timestamp || !signature) return false;

    const signedPayload = `${timestamp}.${payload}`;
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(signedPayload)
      .digest("hex");

    try {
      const bufSig = Buffer.from(signature, "hex");
      const bufExpected = Buffer.from(expectedSignature, "hex");
      if (bufSig.length !== bufExpected.length) return false;
      return crypto.timingSafeEqual(bufSig, bufExpected);
    } catch {
      return false;
    }
  }
}
