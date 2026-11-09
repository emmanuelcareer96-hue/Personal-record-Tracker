import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export const getAuthenticatedUser = cache(async () => {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, email, timezone, week_start_day, currency, subscription_status, trial_ends_at, api_key, calendar_token, billing_provider")
      .eq("id", user.id)
      .maybeSingle();

    return {
      user,
      profile: profile || {
        id: user.id,
        email: user.email,
        timezone: "UTC",
        week_start_day: 1,
        currency: "USD",
        subscription_status: "trialing",
        trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString(),
        api_key: null,
        calendar_token: null,
        billing_provider: "stripe",
      },
    };
  } catch {
    return null;
  }
});
