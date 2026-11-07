import { describe, it, expect } from "vitest";
import { sanitizeRedirectPath } from "@/lib/security/redirect";

describe("Security: sanitizeRedirectPath (Open Redirect Prevention)", () => {
  it("allows valid internal relative dashboard paths", () => {
    expect(sanitizeRedirectPath("/today")).toBe("/today");
    expect(sanitizeRedirectPath("/settings")).toBe("/settings");
    expect(sanitizeRedirectPath("/records?type=task&status=done")).toBe("/records?type=task&status=done");
    expect(sanitizeRedirectPath("/month?date=2026-11-01#metrics")).toBe("/month?date=2026-11-01#metrics");
  });

  it("rejects absolute external URLs and protocol-relative attacks", () => {
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/today");
    expect(sanitizeRedirectPath("http://evil.com/login")).toBe("/today");
    expect(sanitizeRedirectPath("//evil.com")).toBe("/today");
    expect(sanitizeRedirectPath("//evil.com/today")).toBe("/today");
    expect(sanitizeRedirectPath("///evil.com")).toBe("/today");
  });

  it("rejects backslash evasion attempts", () => {
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/today");
    expect(sanitizeRedirectPath("\\evil.com")).toBe("/today");
    expect(sanitizeRedirectPath("/settings\\evil")).toBe("/today");
  });

  it("rejects script or data schemes", () => {
    expect(sanitizeRedirectPath("javascript:alert(1)")).toBe("/today");
    expect(sanitizeRedirectPath("data:text/html,<script>alert(1)</script>")).toBe("/today");
  });

  it("handles null, undefined, or empty inputs gracefully", () => {
    expect(sanitizeRedirectPath(null)).toBe("/today");
    expect(sanitizeRedirectPath(undefined)).toBe("/today");
    expect(sanitizeRedirectPath("")).toBe("/today");
    expect(sanitizeRedirectPath("   ")).toBe("/today");
    expect(sanitizeRedirectPath(null, "/settings")).toBe("/settings");
  });
});
