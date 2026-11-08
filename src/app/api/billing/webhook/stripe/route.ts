import { NextRequest, NextResponse } from "next/server";
import { StripeBillingService } from "@/lib/billing/stripe";
import { createServiceClient } from "@/lib/supabase/service";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("stripe-signature");
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    const stripeService = new StripeBillingService();

    // Verify webhook signature if webhook secret is configured
    if (webhookSecret && webhookSecret !== "mock_webhook_secret") {
      if (!signature || !stripeService.verifyWebhookSignature(rawBody, signature, webhookSecret)) {
        return new NextResponse("Invalid Stripe signature", { status: 400 });
      }
    }

    const event = JSON.parse(rawBody);
    const supabase = createServiceClient();

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const userId = session.client_reference_id || session.metadata?.userId;
        const planId = session.metadata?.planId || "solo_monthly";
        const customerId = session.customer;
        const subscriptionId = session.subscription || null;

        if (userId) {
          await (supabase
            .from("profiles") as any)
            .update({
              subscription_status: "active",
              customer_id: customerId,
              subscription_id: subscriptionId,
              plan_id: planId,
              billing_provider: "stripe",
            })
            .eq("id", userId);
        }
        break;
      }

      case "customer.subscription.updated": {
        const sub = event.data.object;
        const customerId = sub.customer;
        const status = sub.status === "active" ? "active" : sub.status === "past_due" ? "past_due" : "canceled";

        if (customerId) {
          await (supabase
            .from("profiles") as any)
            .update({
              subscription_status: status,
              subscription_id: sub.id,
            })
            .eq("customer_id", customerId);
        }
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object;
        const customerId = sub.customer;

        if (customerId) {
          await (supabase
            .from("profiles") as any)
            .update({
              subscription_status: "canceled",
            })
            .eq("customer_id", customerId);
        }
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    return new NextResponse(`Stripe Webhook Error: ${err.message}`, { status: 400 });
  }
}
