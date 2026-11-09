import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/services/auth-user";
import { MonthlyView } from "@/components/monthly/monthly-view";

export default async function MonthPage() {
  const authData = await getAuthenticatedUser();

  if (!authData?.user) {
    redirect("/login");
  }

  const profile = authData.profile;
  const currencySymbol = profile.currency === "EUR" ? "€" : profile.currency === "GBP" ? "£" : "$";

  return (
    <MonthlyView
      userTimezone={profile.timezone}
      currency={currencySymbol}
    />
  );
}
