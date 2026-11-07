import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { isDemoAccessAllowed } from "@/lib/security/demo";

describe("Security: isDemoAccessAllowed (Demo Mode Route Guard)", () => {
  const originalEnv = process.env.NODE_ENV;
  const originalDemoFlag = process.env.ENABLE_DEMO_MODE;

  beforeEach(() => {
    delete process.env.ENABLE_DEMO_MODE;
  });

  afterEach(() => {
    (process.env as any).NODE_ENV = originalEnv;
    if (originalDemoFlag !== undefined) {
      process.env.ENABLE_DEMO_MODE = originalDemoFlag;
    } else {
      delete process.env.ENABLE_DEMO_MODE;
    }
  });

  it("denies access if cookie is missing or not 'true'", () => {
    expect(isDemoAccessAllowed(null)).toBe(false);
    expect(isDemoAccessAllowed(undefined)).toBe(false);
    expect(isDemoAccessAllowed("false")).toBe(false);
    expect(isDemoAccessAllowed("random_token")).toBe(false);
  });

  it("blocks demo access in production when ENABLE_DEMO_MODE is not set", () => {
    (process.env as any).NODE_ENV = "production";
    delete process.env.ENABLE_DEMO_MODE;
    expect(isDemoAccessAllowed("true")).toBe(false);
  });

  it("allows demo access in production only when ENABLE_DEMO_MODE is explicitly 'true'", () => {
    (process.env as any).NODE_ENV = "production";
    process.env.ENABLE_DEMO_MODE = "true";
    expect(isDemoAccessAllowed("true")).toBe(true);
  });

  it("allows demo access in development mode for seamless local evaluation", () => {
    (process.env as any).NODE_ENV = "development";
    expect(isDemoAccessAllowed("true")).toBe(true);
  });
});
