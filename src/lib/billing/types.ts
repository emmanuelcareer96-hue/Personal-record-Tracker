export type BillingProviderType = "stripe" | "lemonsqueezy";

export type SubscriptionPlanId = "solo_monthly" | "founder_annual" | "lifetime";

export interface PlanConfig {
  id: SubscriptionPlanId;
  name: string;
  price: number;
  interval: "month" | "year" | "lifetime";
  stripePriceId?: string;
  lemonVariantId?: string;
}

export const PLANS: Record<SubscriptionPlanId, PlanConfig> = {
  solo_monthly: {
    id: "solo_monthly",
    name: "Solo Monthly",
    price: 14,
    interval: "month",
    stripePriceId: process.env.STRIPE_PRICE_SOLO_MONTHLY || "price_solo_monthly",
    lemonVariantId: process.env.LEMON_VARIANT_SOLO_MONTHLY || "variant_solo_monthly",
  },
  founder_annual: {
    id: "founder_annual",
    name: "Founder Annual",
    price: 99,
    interval: "year",
    stripePriceId: process.env.STRIPE_PRICE_FOUNDER_ANNUAL || "price_founder_annual",
    lemonVariantId: process.env.LEMON_VARIANT_FOUNDER_ANNUAL || "variant_founder_annual",
  },
  lifetime: {
    id: "lifetime",
    name: "Lifetime Access",
    price: 199,
    interval: "lifetime",
    stripePriceId: process.env.STRIPE_PRICE_LIFETIME || "price_lifetime",
    lemonVariantId: process.env.LEMON_VARIANT_LIFETIME || "variant_lifetime",
  },
};

export interface CreateCheckoutParams {
  userId: string;
  userEmail: string;
  planId: SubscriptionPlanId;
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutResult {
  checkoutUrl: string;
  sessionId?: string;
  provider: BillingProviderType;
}

export interface BillingService {
  createCheckoutSession(params: CreateCheckoutParams): Promise<CheckoutResult>;
  createPortalSession(customerId: string, returnUrl: string): Promise<string>;
}
