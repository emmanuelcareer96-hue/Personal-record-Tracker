import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUserProfile } from "@/lib/services/records";
import { MonthlyView } from "@/components/monthly/monthly-view";

export default async function MonthPage() {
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
    <MonthlyView
      userTimezone={profile.timezone}
      currency={currencySymbol}
    />
  );
}
