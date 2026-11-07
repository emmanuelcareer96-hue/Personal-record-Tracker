import { describe, it, expect, beforeEach } from "vitest";
import { checkRateLimit, resetRateLimit, clearAllRateLimits } from "@/lib/security/rate-limit";

describe("Sliding-Window Rate Limiter (BUG-13)", () => {
  beforeEach(() => {
    clearAllRateLimits();
  });

  it("allows requests under the limit", () => {
    const opts = { windowMs: 10000, maxRequests: 3 };
    const r1 = checkRateLimit("user-ip-1", opts);
    expect(r1.success).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = checkRateLimit("user-ip-1", opts);
    expect(r2.success).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = checkRateLimit("user-ip-1", opts);
    expect(r3.success).toBe(true);
    expect(r3.remaining).toBe(0);
  });

  it("blocks requests that exceed the limit", () => {
    const opts = { windowMs: 10000, maxRequests: 2 };
    checkRateLimit("user-ip-blocked", opts);
    checkRateLimit("user-ip-blocked", opts);

    const blocked = checkRateLimit("user-ip-blocked", opts);
    expect(blocked.success).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetMs).toBeGreaterThan(0);
  });

  it("isolates rate limits per identifier", () => {
    const opts = { windowMs: 10000, maxRequests: 1 };
    const rA = checkRateLimit("user-A", opts);
    expect(rA.success).toBe(true);

    // user A is blocked now
    expect(checkRateLimit("user-A", opts).success).toBe(false);

    // user B is unaffected
    const rB = checkRateLimit("user-B", opts);
    expect(rB.success).toBe(true);
  });

  it("allows reset of identifier rate limit", () => {
    const opts = { windowMs: 10000, maxRequests: 1 };
    checkRateLimit("user-reset", opts);
    expect(checkRateLimit("user-reset", opts).success).toBe(false);

    resetRateLimit("user-reset");
    expect(checkRateLimit("user-reset", opts).success).toBe(true);
  });
});
