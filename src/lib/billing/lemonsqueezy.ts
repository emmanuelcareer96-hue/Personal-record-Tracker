import { BillingService, CreateCheckoutParams, CheckoutResult, PLANS } from "./types";
import crypto from "crypto";

export class LemonSqueezyBillingService implements BillingService {
  private apiKey: string | undefined;
  private storeId: string | undefined;

  constructor() {
    this.apiKey = process.env.LEMON_SQUEEZY_API_KEY;
    this.storeId = process.env.LEMON_SQUEEZY_STORE_ID;
  }

  async createCheckoutSession(params: CreateCheckoutParams): Promise<CheckoutResult> {
    const plan = PLANS[params.planId];
    if (!plan) throw new Error(`Invalid plan: ${params.planId}`);

    if (this.apiKey && this.storeId && !this.apiKey.startsWith("mock_")) {
      const variantId = plan.lemonVariantId;

      const payload = {
        data: {
          type: "checkouts",
          attributes: {
            checkout_data: {
              email: params.userEmail,
              custom: {
                user_id: params.userId,
                plan_id: params.planId,
                provider: "lemonsqueezy",
              },
            },
            product_options: {
              redirect_url: params.successUrl,
            },
          },
          relationships: {
            store: {
              data: {
                type: "stores",
                id: this.storeId,
              },
            },
            variant: {
              data: {
                type: "variants",
                id: variantId,
              },
            },
          },
        },
      };

      const res = await fetch("https://api.lemonsqueezy.com/v1/checkouts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: "application/vnd.api+json",
          "Content-Type": "application/vnd.api+json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.errors?.[0]?.detail || "Lemon Squeezy Checkout creation failed");
      }

      const checkoutData = await res.json();
      const checkoutUrl = checkoutData.data?.attributes?.url;

      return {
        checkoutUrl,
        sessionId: checkoutData.data?.id,
        provider: "lemonsqueezy",
      };
    }

    // Simulation / Development mode
    const mockId = `ls_test_${crypto.randomBytes(16).toString("hex")}`;
    const checkoutUrl = `${params.successUrl}?session_id=${mockId}&provider=lemonsqueezy&plan=${params.planId}&mock=true`;

    return {
      checkoutUrl,
      sessionId: mockId,
      provider: "lemonsqueezy",
    };
  }

  async createPortalSession(customerId: string, returnUrl: string): Promise<string> {
    // Lemon Squeezy portal URLs are hosted at customer portal link
    if (this.apiKey && !this.apiKey.startsWith("mock_")) {
      const res = await fetch(`https://api.lemonsqueezy.com/v1/customers/${customerId}`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: "application/vnd.api+json",
        },
      });

      if (res.ok) {
        const customer = await res.json();
        const portalUrl = customer.data?.attributes?.urls?.customer_portal;
        if (portalUrl) return portalUrl;
      }
    }

    return returnUrl;
  }

  verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
    if (!signature || !secret) return false;

    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(payload)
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
