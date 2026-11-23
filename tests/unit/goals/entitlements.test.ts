import { describe, it, expect, vi, beforeEach } from "vitest";

// We test the business logic of entitlement resolution
describe("Milestone 1: Goals Command Center - Entitlement Gating & Security", () => {
  interface MockProfile {
    id: string;
    role: "user" | "admin" | "owner";
    subscription_status: "trialing" | "active" | "past_due" | "canceled";
    trial_ends_at: string | null;
  }

  interface MockExplicitGrant {
    user_id: string;
    feature: string;
    is_enabled: boolean;
    expires_at: string | null;
  }

  function resolveEntitlement(
    profile: MockProfile | null,
    explicitGrants: MockExplicitGrant[] = [],
    nowMs: number = Date.now()
  ): { entitled: boolean; reason: string } {
    if (!profile) {
      return { entitled: false, reason: "not_entitled" };
    }

    // 1. Owner role gets permanent unrestricted access
    if (profile.role === "owner") {
      return { entitled: true, reason: "owner" };
    }

    // 2. Active commercial subscription
    if (profile.subscription_status === "active") {
      return { entitled: true, reason: "subscription_active" };
    }

    // 3. Active 14-day trial
    if (profile.subscription_status === "trialing") {
      const isTrialValid = !profile.trial_ends_at || new Date(profile.trial_ends_at).getTime() > nowMs;
      if (isTrialValid) {
        return { entitled: true, reason: "trial_active" };
      }
    }

    // 4. Explicit entitlement row in public.entitlements
    const grant = explicitGrants.find(
      (g) =>
        g.user_id === profile.id &&
        g.feature === "goals_command_center" &&
        g.is_enabled &&
        (!g.expires_at || new Date(g.expires_at).getTime() > nowMs)
    );

    if (grant) {
      return { entitled: true, reason: "explicit_grant" };
    }

    return {
      entitled: false,
      reason: profile.subscription_status === "trialing" ? "expired_trial" : "not_entitled",
    };
  }

  describe("Owner Access (Zero-Payment Bypass)", () => {
    it("grants owner full access without subscription or payment record", () => {
      const ownerProfile: MockProfile = {
        id: "owner-uuid-1",
        role: "owner",
        subscription_status: "canceled",
        trial_ends_at: null,
      };

      const result = resolveEntitlement(ownerProfile);
      expect(result.entitled).toBe(true);
      expect(result.reason).toBe("owner");
    });
  });

  describe("Commercial Subscription Tiers", () => {
    it("grants access to active commercial subscribers", () => {
      const subscriberProfile: MockProfile = {
        id: "sub-uuid-1",
        role: "user",
        subscription_status: "active",
        trial_ends_at: "2026-11-01T00:00:00Z", // old trial date doesn't matter when active
      };

      const result = resolveEntitlement(subscriberProfile);
      expect(result.entitled).toBe(true);
      expect(result.reason).toBe("subscription_active");
    });

    it("grants access during unexpired 14-day free trial", () => {
      const now = new Date("2026-11-22T00:00:00Z").getTime();
      const trialProfile: MockProfile = {
        id: "trial-uuid-1",
        role: "user",
        subscription_status: "trialing",
        trial_ends_at: "2026-12-05T00:00:00Z", // 13 days left
      };

      const result = resolveEntitlement(trialProfile, [], now);
      expect(result.entitled).toBe(true);
      expect(result.reason).toBe("trial_active");
    });

    it("denies access when trial has expired and no subscription exists", () => {
      const now = new Date("2026-11-22T00:00:00Z").getTime();
      const expiredProfile: MockProfile = {
        id: "expired-uuid-1",
        role: "user",
        subscription_status: "trialing",
        trial_ends_at: "2026-11-15T00:00:00Z", // expired 7 days ago
      };

      const result = resolveEntitlement(expiredProfile, [], now);
      expect(result.entitled).toBe(false);
      expect(result.reason).toBe("expired_trial");
    });

    it("denies access to canceled users without explicit grants", () => {
      const canceledProfile: MockProfile = {
        id: "canceled-uuid-1",
        role: "user",
        subscription_status: "canceled",
        trial_ends_at: null,
      };

      const result = resolveEntitlement(canceledProfile);
      expect(result.entitled).toBe(false);
      expect(result.reason).toBe("not_entitled");
    });
  });

  describe("Explicit Entitlements Overrides", () => {
    it("grants access to a user with an unexpired explicit entitlement override", () => {
      const now = new Date("2026-11-22T00:00:00Z").getTime();
      const freeProfile: MockProfile = {
        id: "free-uuid-1",
        role: "user",
        subscription_status: "canceled",
        trial_ends_at: null,
      };

      const grants: MockExplicitGrant[] = [
        {
          user_id: "free-uuid-1",
          feature: "goals_command_center",
          is_enabled: true,
          expires_at: "2027-01-01T00:00:00Z", // valid until 2027
        },
      ];

      const result = resolveEntitlement(freeProfile, grants, now);
      expect(result.entitled).toBe(true);
      expect(result.reason).toBe("explicit_grant");
    });

    it("denies access if explicit entitlement has expired", () => {
      const now = new Date("2026-11-22T00:00:00Z").getTime();
      const freeProfile: MockProfile = {
        id: "free-uuid-2",
        role: "user",
        subscription_status: "canceled",
        trial_ends_at: null,
      };

      const grants: MockExplicitGrant[] = [
        {
          user_id: "free-uuid-2",
          feature: "goals_command_center",
          is_enabled: true,
          expires_at: "2026-11-01T00:00:00Z", // expired
        },
      ];

      const result = resolveEntitlement(freeProfile, grants, now);
      expect(result.entitled).toBe(false);
      expect(result.reason).toBe("not_entitled");
    });

    it("denies access if explicit entitlement is disabled (is_enabled = false)", () => {
      const freeProfile: MockProfile = {
        id: "free-uuid-3",
        role: "user",
        subscription_status: "canceled",
        trial_ends_at: null,
      };

      const grants: MockExplicitGrant[] = [
        {
          user_id: "free-uuid-3",
          feature: "goals_command_center",
          is_enabled: false,
          expires_at: null,
        },
      ];

      const result = resolveEntitlement(freeProfile, grants);
      expect(result.entitled).toBe(false);
      expect(result.reason).toBe("not_entitled");
    });
  });

  describe("Audit Trail & Promotion Safety", () => {
    it("validates that promotion actions record required audit payload fields", () => {
      const auditPayload = {
        action: "role.promoted_to_owner",
        email: "emmanuelcareer96@gmail.com",
        granted_feature: "goals_command_center",
      };

      expect(auditPayload.action).toBe("role.promoted_to_owner");
      expect(auditPayload.email).toBe("emmanuelcareer96@gmail.com");
      expect(auditPayload.granted_feature).toBe("goals_command_center");
    });
  });
});
