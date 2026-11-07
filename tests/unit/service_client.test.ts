import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createServiceClient } from "@/lib/supabase/service";

describe("Service Role Client Guard (BUG-15)", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("fails fast in production when SUPABASE_SERVICE_ROLE_KEY is missing", () => {
    (process.env as any).NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    expect(() => createServiceClient()).toThrowError(
      /Missing critical Supabase configuration/
    );
  });

  it("initializes without throwing in development or when keys are present", () => {
    (process.env as any).NODE_ENV = "development";
    expect(() => createServiceClient()).not.toThrow();
  });
});
