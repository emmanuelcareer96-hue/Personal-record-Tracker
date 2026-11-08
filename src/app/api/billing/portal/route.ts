import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { StripeBillingService } from "@/lib/billing/stripe";
import { LemonSqueezyBillingService } from "@/lib/billing/lemonsqueezy";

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
      .select("customer_id, billing_provider")
      .eq("id", user.id)
      .single();

    const returnUrl = `${req.nextUrl.origin}/settings`;
    const customerId = profile?.customer_id;
    const provider = profile?.billing_provider || "stripe";

    if (!customerId) {
      return NextResponse.json({ error: "No active customer record found" }, { status: 400 });
    }

    const service = provider === "lemonsqueezy"
      ? new LemonSqueezyBillingService()
      : new StripeBillingService();

    const portalUrl = await service.createPortalSession(customerId, returnUrl);
    return NextResponse.json({ url: portalUrl });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
