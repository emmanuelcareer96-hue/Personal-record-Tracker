import { NextRequest, NextResponse } from "next/server";
import { LemonSqueezyBillingService } from "@/lib/billing/lemonsqueezy";
import { createServiceClient } from "@/lib/supabase/service";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-signature");
    const webhookSecret = process.env.LEMON_SQUEEZY_WEBHOOK_SECRET;

    const lemonService = new LemonSqueezyBillingService();

    // Verify webhook signature if secret configured
    if (webhookSecret && webhookSecret !== "mock_webhook_secret") {
      if (!signature || !lemonService.verifyWebhookSignature(rawBody, signature, webhookSecret)) {
        return new NextResponse("Invalid Lemon Squeezy signature", { status: 400 });
      }
    }

    const payload = JSON.parse(rawBody);
    const eventName = payload.meta?.event_name;
    const customData = payload.meta?.custom_data;
    const data = payload.data?.attributes;
    const supabase = createServiceClient();

    switch (eventName) {
      case "subscription_created":
      case "order_created": {
        const userId = customData?.user_id;
        const planId = customData?.plan_id || "solo_monthly";
        const customerId = data?.customer_id?.toString();
        const subscriptionId = payload.data?.id?.toString() || null;

        if (userId) {
          await (supabase
            .from("profiles") as any)
            .update({
              subscription_status: "active",
              customer_id: customerId,
              subscription_id: subscriptionId,
              plan_id: planId,
              billing_provider: "lemonsqueezy",
            })
            .eq("id", userId);
        }
        break;
      }

      case "subscription_updated": {
        const customerId = data?.customer_id?.toString();
        const status = data?.status === "active" ? "active" : data?.status === "past_due" ? "past_due" : "canceled";

        if (customerId) {
          await (supabase
            .from("profiles") as any)
            .update({
              subscription_status: status,
              subscription_id: payload.data?.id?.toString(),
            })
            .eq("customer_id", customerId);
        }
        break;
      }

      case "subscription_cancelled":
      case "subscription_expired": {
        const customerId = data?.customer_id?.toString();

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
    return new NextResponse(`Lemon Squeezy Webhook Error: ${err.message}`, { status: 400 });
  }
}
