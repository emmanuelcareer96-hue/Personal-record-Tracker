import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { Database } from "@/types/database";

// Ensure server-side compatibility in Node.js 20 where global WebSocket is not available
if (typeof globalThis !== "undefined" && !(globalThis as any).WebSocket) {
  (globalThis as any).WebSocket = class {} as any;
}

let serviceClient: ReturnType<typeof createSupabaseClient<Database>> | null = null;

/**
 * Creates or retrieves a Supabase client with the service-role key.
 * Used exclusively for server-side background engines, cron jobs, and email digests.
 * NEVER exposed to the browser.
 */
export function createServiceClient() {
  const isProd = process.env.NODE_ENV === "production";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (isProd && (!supabaseUrl || !serviceRoleKey)) {
    throw new Error(
      "Missing critical Supabase configuration: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be defined in production."
    );
  }

  const effectiveUrl = supabaseUrl || "https://mock.supabase.co";
  const effectiveKey =
    serviceRoleKey ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "mock-service-role-key";

  if (!serviceClient) {
    serviceClient = createSupabaseClient<Database>(effectiveUrl, effectiveKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return serviceClient;
}
