import { describe, it, expect } from "vitest";
import { z } from "zod";

const registerValidationSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(6),
    confirmPassword: z.string().min(6),
    timezone: z.string().default("UTC"),
    currency: z.string().default("USD"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

describe("Auth Validation Rules", () => {
  it("accepts valid registration credentials", () => {
    const validData = {
      email: "user@example.com",
      password: "securePassword123",
      confirmPassword: "securePassword123",
      timezone: "America/New_York",
      currency: "USD",
    };
    const parsed = registerValidationSchema.safeParse(validData);
    expect(parsed.success).toBe(true);
  });

  it("rejects mismatched passwords during registration", () => {
    const invalidData = {
      email: "user@example.com",
      password: "passwordA",
      confirmPassword: "passwordB",
      timezone: "UTC",
      currency: "USD",
    };
    const parsed = registerValidationSchema.safeParse(invalidData);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0]?.message).toBe("Passwords do not match");
    }
  });

  it("rejects invalid email formats", () => {
    const invalidData = {
      email: "not-an-email",
      password: "password123",
      confirmPassword: "password123",
      timezone: "UTC",
      currency: "USD",
    };
    const parsed = registerValidationSchema.safeParse(invalidData);
    expect(parsed.success).toBe(false);
  });

  it("rejects short passwords under 6 characters", () => {
    const invalidData = {
      email: "user@example.com",
      password: "123",
      confirmPassword: "123",
      timezone: "UTC",
      currency: "USD",
    };
    const parsed = registerValidationSchema.safeParse(invalidData);
    expect(parsed.success).toBe(false);
  });
});
