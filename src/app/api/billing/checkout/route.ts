import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { StripeBillingService } from "@/lib/billing/stripe";
import { SubscriptionPlanId } from "@/lib/billing/types";
import { z } from "zod";

const CheckoutSchema = z.object({
  planId: z.enum(["solo_monthly", "founder_annual", "lifetime"]),
});

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CheckoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { planId } = parsed.data;
    const origin = req.nextUrl.origin;
    const successUrl = `${origin}/today?upgraded=true&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${origin}/pricing?canceled=true`;

    const stripeService = new StripeBillingService();
    const result = await stripeService.createCheckoutSession({
      userId: user.id,
      userEmail: user.email || "user@example.com",
      planId: planId as SubscriptionPlanId,
      successUrl,
      cancelUrl,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
