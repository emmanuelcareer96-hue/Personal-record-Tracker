import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/services/auth-user";
import { WeeklyView } from "@/components/weekly/weekly-view";

export default async function WeekPage() {
  const authData = await getAuthenticatedUser();

  if (!authData?.user) {
    redirect("/login");
  }

  const profile = authData.profile;
  const currencySymbol = profile.currency === "EUR" ? "€" : profile.currency === "GBP" ? "£" : "$";

  return (
    <WeeklyView
      userTimezone={profile.timezone}
      currency={currencySymbol}
    />
  );
}
