import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUserProfile } from "@/lib/services/records";
import { CategoryManager } from "@/components/settings/category-manager";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { RecurringRulesManager } from "@/components/settings/recurring-rules-manager";
import { SecuritySettingsForm } from "@/components/settings/security-settings-form";
import { BillingSettingsCard } from "@/components/settings/billing-settings-card";
import { DangerZone } from "@/components/settings/danger-zone";
import { calculateDaysRemaining } from "@/lib/utils/dates";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getUserProfile(user.id);
  const daysRemaining = calculateDaysRemaining((profile as any)?.trial_ends_at);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          Settings & Configuration
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Manage your custom categories, automated recurring rules, timezone, currency, and notifications.
        </p>
      </div>

      <BillingSettingsCard
        subscriptionStatus={(profile as any)?.subscription_status}
        daysRemaining={daysRemaining}
        planId={(profile as any)?.plan_id}
        customerId={(profile as any)?.customer_id}
      />

      <CategoryManager />

      <RecurringRulesManager />

      <ProfileSettingsForm initialProfile={profile} />

      <SecuritySettingsForm />

      <DangerZone />
    </div>
  );
}
