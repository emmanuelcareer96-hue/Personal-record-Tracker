import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DailyView } from "@/components/daily/daily-view";
import { getUserProfile } from "@/lib/services/records";

export default async function TodayPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getUserProfile(user.id);
  const currencySymbol = profile.currency === "EUR" ? "€" : profile.currency === "GBP" ? "£" : "$";

  return (
    <DailyView
      userTimezone={profile.timezone}
      currency={currencySymbol}
    />
  );
}
