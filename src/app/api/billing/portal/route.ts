import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { StripeBillingService } from "@/lib/billing/stripe";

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

    const { data: profile } = await (supabase
      .from("profiles") as any)
      .select("customer_id")
      .eq("id", user.id)
      .single();

    const returnUrl = `${req.nextUrl.origin}/settings`;
    const customerId = profile?.customer_id;

    if (!customerId) {
      return NextResponse.json({ error: "No active Stripe customer record found" }, { status: 400 });
    }

    const stripeService = new StripeBillingService();
    const portalUrl = await stripeService.createPortalSession(customerId, returnUrl);
    return NextResponse.json({ url: portalUrl });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
