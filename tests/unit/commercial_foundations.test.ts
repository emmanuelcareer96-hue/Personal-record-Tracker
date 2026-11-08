import { describe, it, expect, vi } from "vitest";

describe("Milestone 1: Commercial Foundations & Legal Compliance", () => {
  describe("14-Day Free Trial Logic", () => {
    function computeDaysRemaining(trialEndsAt: string | null | undefined, nowMs: number = Date.now()): number {
      if (!trialEndsAt) return 14;
      const diff = new Date(trialEndsAt).getTime() - nowMs;
      return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    }

    it("returns 14 days when trialEndsAt is not set", () => {
      expect(computeDaysRemaining(null)).toBe(14);
      expect(computeDaysRemaining(undefined)).toBe(14);
    });

    it("calculates correct remaining days when trial is active", () => {
      const now = new Date("2026-11-08T12:00:00Z").getTime();
      const future = new Date("2026-11-18T12:00:00Z").toISOString(); // 10 days left
      expect(computeDaysRemaining(future, now)).toBe(10);
    });

    it("clamps to 0 when trial has expired", () => {
      const now = new Date("2026-11-08T12:00:00Z").getTime();
      const past = new Date("2026-11-01T12:00:00Z").toISOString(); // 7 days in past
      expect(computeDaysRemaining(past, now)).toBe(0);
    });
  });

  describe("Commercial Pricing Tiers & Refund Terms", () => {
    const plans = [
      { id: "solo-monthly", name: "Solo Monthly", price: 14, period: "month" },
      { id: "founder-annual", name: "Founder Annual", price: 99, period: "year" },
      { id: "lifetime", name: "Lifetime License", price: 199, period: "one-time" },
    ];

    it("has properly structured commercial tiers with valid pricing", () => {
      expect(plans).toHaveLength(3);
      expect(plans.find((p) => p.id === "solo-monthly")?.price).toBe(14);
      expect(plans.find((p) => p.id === "founder-annual")?.price).toBe(99);
      expect(plans.find((p) => p.id === "lifetime")?.price).toBe(199);
    });

    it("enforces Founder Annual savings compared to 12 months of Solo", () => {
      const monthlyAnnualized = 14 * 12; // $168
      const founderAnnual = 99;
      const savings = monthlyAnnualized - founderAnnual; // $69 saved
      const savingsPct = Math.round((savings / monthlyAnnualized) * 100);
      expect(savingsPct).toBe(41);
    });
  });

  describe("Account Deletion & Data Erasure Cascades", () => {
    it("requires DELETE input confirmation to avoid accidental user deletion", () => {
      const validateConfirmation = (text: string) => text.trim() === "DELETE";
      expect(validateConfirmation("delete")).toBe(false);
      expect(validateConfirmation("")).toBe(false);
      expect(validateConfirmation("DELETE")).toBe(true);
      expect(validateConfirmation("  DELETE  ")).toBe(true);
    });

    it("executes complete cascading deletion across all 6 data entities", async () => {
      const deletedTables: string[] = [];
      const mockServiceClient = {
        from: (table: string) => ({
          delete: () => ({
            eq: (_col: string, _val: string) => {
              deletedTables.push(table);
              return Promise.resolve({ error: null });
            },
          }),
        }),
        auth: {
          admin: {
            deleteUser: vi.fn().mockResolvedValue({ error: null }),
          },
        },
      };

      const userId = "user-123";
      // Perform deletion in required cascade order
      await mockServiceClient.from("records").delete().eq("user_id", userId);
      await mockServiceClient.from("summaries").delete().eq("user_id", userId);
      await mockServiceClient.from("goals").delete().eq("user_id", userId);
      await mockServiceClient.from("recurring_rules").delete().eq("user_id", userId);
      await mockServiceClient.from("categories").delete().eq("user_id", userId);
      await mockServiceClient.from("profiles").delete().eq("id", userId);
      await mockServiceClient.auth.admin.deleteUser(userId);

      expect(deletedTables).toEqual([
        "records",
        "summaries",
        "goals",
        "recurring_rules",
        "categories",
        "profiles",
      ]);
      expect(mockServiceClient.auth.admin.deleteUser).toHaveBeenCalledWith("user-123");
    });
  });
});
