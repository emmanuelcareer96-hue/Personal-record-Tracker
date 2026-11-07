/**
 * Security helper to verify whether Demo Mode access is permissible.
 * In production, demo access is strictly prohibited unless explicitly enabled
 * via the server environment variable ENABLE_DEMO_MODE=true.
 */
export function isDemoAccessAllowed(cookieVal?: string | null): boolean {
  if (cookieVal !== "true") {
    return false;
  }

  // If in production, strictly require server-side opt-in flag
  if (process.env.NODE_ENV === "production") {
    return process.env.ENABLE_DEMO_MODE === "true";
  }

  // In development and test environments, allow demo access for previewing
  return true;
}
