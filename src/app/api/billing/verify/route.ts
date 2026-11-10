import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { StripeBillingService } from "@/lib/billing/stripe";
import { createServiceClient } from "@/lib/supabase/service";

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("session_id");

    if (!sessionId) {
      return NextResponse.json({ error: "session_id is required" }, { status: 400 });
    }

    const stripeService = new StripeBillingService();
    const session = await stripeService.retrieveCheckoutSession(sessionId);

    if (!session) {
      return NextResponse.json({ error: "Checkout session not found" }, { status: 404 });
    }

    // Verify session belongs to authenticated user
    const sessionUserId = session.client_reference_id || session.metadata?.userId;
    if (sessionUserId && sessionUserId !== user.id) {
      return NextResponse.json({ error: "Session does not match authenticated user" }, { status: 403 });
    }

    // Check payment completion
    const isPaid = session.payment_status === "paid" || session.status === "complete";
    if (isPaid) {
      const serviceClient = createServiceClient();
      const planId = session.metadata?.planId || "solo_monthly";
      const customerId = session.customer;
      const subscriptionId = session.subscription || null;

      await (serviceClient
        .from("profiles") as any)
        .update({
          subscription_status: "active",
          customer_id: customerId,
          subscription_id: subscriptionId,
          plan_id: planId,
          billing_provider: "stripe",
        })
        .eq("id", user.id);

      return NextResponse.json({
        success: true,
        status: "active",
        planId,
      });
    }

    return NextResponse.json({
      success: false,
      status: session.status,
      paymentStatus: session.payment_status,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
