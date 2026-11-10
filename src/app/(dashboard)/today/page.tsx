import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/services/auth-user";
import { DailyView } from "@/components/daily/daily-view";
import { StripeBillingService } from "@/lib/billing/stripe";
import { createServiceClient } from "@/lib/supabase/service";

interface Props {
  searchParams?: Promise<{ upgraded?: string; session_id?: string; canceled?: string }>;
}

export default async function TodayPage({ searchParams }: Props) {
  const authData = await getAuthenticatedUser();

  if (!authData?.user) {
    redirect("/login");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  let upgradedBanner = resolvedParams.upgraded === "true";

  // If session_id is returned from Stripe Checkout, verify immediately and activate
  if (resolvedParams.session_id) {
    try {
      const stripe = new StripeBillingService();
      const session = await stripe.retrieveCheckoutSession(resolvedParams.session_id);
      if (session && (session.payment_status === "paid" || session.status === "complete")) {
        const serviceClient = createServiceClient();
        await (serviceClient
          .from("profiles") as any)
          .update({
            subscription_status: "active",
            customer_id: session.customer,
            subscription_id: session.subscription || null,
            plan_id: session.metadata?.planId || "solo_monthly",
            billing_provider: "stripe",
          })
          .eq("id", authData.user.id);
        upgradedBanner = true;
      }
    } catch (e) {
      console.error("Failed to verify Stripe checkout session:", e);
    }
  }

  const profile = authData.profile;
  const currencySymbol = profile.currency === "EUR" ? "€" : profile.currency === "GBP" ? "£" : "$";

  return (
    <DailyView
      userTimezone={profile.timezone}
      currency={currencySymbol}
      upgradedBanner={upgradedBanner}
    />
  );
}
