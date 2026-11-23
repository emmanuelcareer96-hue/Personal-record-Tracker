import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { Database } from "@/types/database";

export const GOALS_ENTITLEMENT = "goals_command_center";

export interface EntitlementCheckResult {
  entitled: boolean;
  reason: "owner" | "subscription_active" | "trial_active" | "explicit_grant" | "expired_trial" | "not_entitled";
  role?: "user" | "admin" | "owner";
  expiresAt?: string | null;
}

/**
 * Checks whether a given user has access to a specific premium feature.
 * Logic:
 * 1. Owner role always has unrestricted permanent access.
 * 2. Active subscription or unexpired 14-day trial has access.
 * 3. Explicit active grant in public.entitlements table has access.
 */
export async function checkUserEntitlement(
  userId: string,
  feature: string = GOALS_ENTITLEMENT
): Promise<EntitlementCheckResult> {
  const supabase = createServiceClient();

  // 1. Fetch user profile
  const { data } = await supabase
    .from("profiles")
    .select("role, subscription_status, trial_ends_at")
    .eq("id", userId)
    .maybeSingle();

  const profile = data as unknown as {
    role: "user" | "admin" | "owner";
    subscription_status: Database["public"]["Tables"]["profiles"]["Row"]["subscription_status"];
    trial_ends_at: string | null;
  } | null;

  if (!profile) {
    return { entitled: false, reason: "not_entitled" };
  }

  // 2. Owner role gets permanent unrestricted access
  if (profile.role === "owner") {
    return { entitled: true, reason: "owner", role: "owner" };
  }

  // 3. Active commercial subscription
  if (profile.subscription_status === "active") {
    return { entitled: true, reason: "subscription_active", role: profile.role };
  }

  // 4. Active trial
  if (profile.subscription_status === "trialing") {
    const isTrialValid = !profile.trial_ends_at || new Date(profile.trial_ends_at).getTime() > Date.now();
    if (isTrialValid) {
      return {
        entitled: true,
        reason: "trial_active",
        role: profile.role,
        expiresAt: profile.trial_ends_at,
      };
    }
  }

  // 5. Explicit entitlement row in public.entitlements
  const { data: explicitData } = await supabase
    .from("entitlements")
    .select("is_enabled, expires_at")
    .eq("user_id", userId)
    .eq("feature", feature)
    .eq("is_enabled", true)
    .maybeSingle();

  const explicitGrant = explicitData as unknown as {
    is_enabled: boolean;
    expires_at: string | null;
  } | null;

  if (explicitGrant) {
    const isUnexpired = !explicitGrant.expires_at || new Date(explicitGrant.expires_at).getTime() > Date.now();
    if (isUnexpired) {
      return {
        entitled: true,
        reason: "explicit_grant",
        role: profile.role,
        expiresAt: explicitGrant.expires_at,
      };
    }
  }

  const isExpiredTrial = profile.subscription_status === "trialing";
  return {
    entitled: false,
    reason: isExpiredTrial ? "expired_trial" : "not_entitled",
    role: profile.role,
  };
}

/**
 * Server Component / Server Action guard for Goals Command Center.
 * Redirects unauthenticated users to /login and unentitled users to /goals/locked.
 */
export async function requireGoalsEntitlement(options: { redirectOnFail?: boolean } = { redirectOnFail: true }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (options.redirectOnFail) {
      redirect("/login?redirectTo=/goals");
    }
    return { user: null, entitled: false, reason: "not_entitled" as const, role: undefined, expiresAt: undefined };
  }

  const check = await checkUserEntitlement(user.id, GOALS_ENTITLEMENT);

  if (!check.entitled && options.redirectOnFail) {
    redirect("/goals/locked");
  }

  return { user, ...check };
}
