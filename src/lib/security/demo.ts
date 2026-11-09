/**
 * Demo mode has been permanently removed per commercial launch requirements.
 * Always returns false.
 */
export function isDemoAccessAllowed(_cookieVal?: string | null): boolean {
  return false;
}
