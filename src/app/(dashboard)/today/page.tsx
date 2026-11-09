import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/services/auth-user";
import { DailyView } from "@/components/daily/daily-view";

export default async function TodayPage() {
  const authData = await getAuthenticatedUser();

  if (!authData?.user) {
    redirect("/login");
  }

  const profile = authData.profile;
  const currencySymbol = profile.currency === "EUR" ? "€" : profile.currency === "GBP" ? "£" : "$";

  return (
    <DailyView
      userTimezone={profile.timezone}
      currency={currencySymbol}
    />
  );
}
