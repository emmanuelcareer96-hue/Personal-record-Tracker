import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch user profile for timezone and preferences
  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone, week_start_day, currency, subscription_status, trial_ends_at")
    .eq("id", user.id)
    .single();

  return (
    <DashboardShell user={{ email: user.email }} profile={profile}>
      {children}
    </DashboardShell>
  );
}
