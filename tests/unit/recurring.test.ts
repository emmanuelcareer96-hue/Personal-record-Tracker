import { describe, it, expect } from "vitest";
import { calculateNextDueDate } from "@/lib/recurring/engine";
import {
  CreateRecurringRuleSchema,
  RecurringTemplateSchema,
} from "@/lib/validations/recurring";

describe("Recurring Rules Engine & Validation", () => {
  describe("calculateNextDueDate", () => {
    it("advances daily rules by exactly 1 day", () => {
      const baseDate = "2026-11-06T10:00:00.000Z";
      const nextDue = calculateNextDueDate(baseDate, "daily");
      expect(nextDue).toBe("2026-11-07T10:00:00.000Z");
    });

    it("advances weekly rules by exactly 7 days", () => {
      const baseDate = "2026-11-06T10:00:00.000Z";
      const nextDue = calculateNextDueDate(baseDate, "weekly");
      expect(nextDue).toBe("2026-11-13T10:00:00.000Z");
    });

    it("advances monthly rules across calendar months", () => {
      const baseDate = "2026-10-15T09:00:00.000Z";
      const nextDue = calculateNextDueDate(baseDate, "monthly");
      expect(nextDue).toBe("2026-11-15T09:00:00.000Z");
    });

    it("handles month rollover into new year", () => {
      const baseDate = "2026-12-01T12:00:00.000Z";
      const nextDue = calculateNextDueDate(baseDate, "monthly");
      expect(nextDue).toBe("2027-01-01T12:00:00.000Z");
    });
  });

  describe("Recurring Validations", () => {
    it("validates valid habit recurring rule template", () => {
      const template = {
        type: "habit",
        title: "Daily Morning Meditation",
        numeric_value: 1,
        unit: null,
        payload: { target_daily: 1 },
      };

      const parsed = RecurringTemplateSchema.safeParse(template);
      expect(parsed.success).toBe(true);
    });

    it("rejects empty title in rule template", () => {
      const template = {
        type: "task",
        title: "",
      };

      const parsed = RecurringTemplateSchema.safeParse(template);
      expect(parsed.success).toBe(false);
    });

    it("validates full CreateRecurringRule input", () => {
      const input = {
        frequency: "weekly",
        record_template: {
          type: "money",
          title: "Weekly Grocery Budget",
          numeric_value: 150,
          unit: "USD",
          payload: { transaction_type: "expense" },
        },
        is_active: true,
      };

      const parsed = CreateRecurringRuleSchema.safeParse(input);
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.frequency).toBe("weekly");
        expect(parsed.data.record_template.type).toBe("money");
      }
    });

    it("rejects invalid frequency", () => {
      const input = {
        frequency: "hourly",
        record_template: {
          type: "task",
          title: "Check emails",
        },
      };

      const parsed = CreateRecurringRuleSchema.safeParse(input);
      expect(parsed.success).toBe(false);
    });
  });
});
