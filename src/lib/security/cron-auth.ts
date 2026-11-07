import crypto from "crypto";
import { NextRequest } from "next/server";

/**
 * Constant-time comparison between two strings to prevent timing attacks (CWE-208).
 */
export function timingSafeEqualString(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") {
    return false;
  }

  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);

  if (bufA.length !== bufB.length) {
    // Perform dummy timing comparison to maintain constant time
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }

  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies that an incoming request has a valid Bearer token matching CRON_SECRET.
 * Disallows query parameter tokens to prevent logging secrets in URLs.
 */
export function verifyCronAuthorization(request: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || cronSecret.length < 16) {
    // If CRON_SECRET is unconfigured or insecure, reject unless strictly in development
    if (process.env.NODE_ENV === "development") {
      return true;
    }
    return false;
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.substring(7).trim();
    return timingSafeEqualString(token, cronSecret);
  }

  const xCronSecret = request.headers.get("x-cron-secret");
  if (xCronSecret) {
    return timingSafeEqualString(xCronSecret.trim(), cronSecret);
  }

  return false;
}
