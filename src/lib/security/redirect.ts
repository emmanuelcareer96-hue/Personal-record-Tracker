/**
 * Sanitizes and validates internal redirect paths.
 * Prevents Open Redirect attacks (CWE-601) via protocol-relative URLs,
 * external schemes, or backslash path-confusion.
 */
export function sanitizeRedirectPath(
  rawPath: unknown,
  fallbackPath: string = "/today"
): string {
  if (typeof rawPath !== "string") {
    return fallbackPath;
  }

  const trimmed = rawPath.trim();

  // Must begin with a single '/' and cannot start with '//' or '/\'
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\") || trimmed.startsWith("\\")) {
    return fallbackPath;
  }

  // Reject external URL schemes or Windows UNC network paths
  if (
    /^(?:[a-z]+:)?\/\//i.test(trimmed) ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ||
    trimmed.includes("\\")
  ) {
    return fallbackPath;
  }

  // Whitelist safe URI characters for path, query, and hash
  // e.g. /today, /records?from=2026-11-01&type=task
  if (/^[\/a-zA-Z0-9_\-\.~!$&'()*+,;=:@%?#]+$/.test(trimmed)) {
    return trimmed;
  }

  return fallbackPath;
}
