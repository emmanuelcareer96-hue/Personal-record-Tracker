import { describe, it, expect } from "vitest";
import { timingSafeEqualString } from "@/lib/security/cron-auth";

describe("Security: timingSafeEqualString", () => {
  it("returns true for identical secrets", () => {
    expect(timingSafeEqualString("secret-123", "secret-123")).toBe(true);
    expect(timingSafeEqualString("a".repeat(64), "a".repeat(64))).toBe(true);
  });

  it("returns false for different secrets of equal length", () => {
    expect(timingSafeEqualString("secret-123", "secret-456")).toBe(false);
  });

  it("returns false for different secrets of different lengths without throwing", () => {
    expect(timingSafeEqualString("secret-123", "secret-1234")).toBe(false);
    expect(timingSafeEqualString("short", "much-longer-string-value")).toBe(false);
  });

  it("handles empty or non-string inputs safely", () => {
    expect(timingSafeEqualString("", "")).toBe(true);
    expect(timingSafeEqualString("token", "")).toBe(false);
    expect(timingSafeEqualString(null as any, "token")).toBe(false);
    expect(timingSafeEqualString("token", undefined as any)).toBe(false);
  });
});
