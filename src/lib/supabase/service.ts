import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { Database } from "@/types/database";

let serviceClient: ReturnType<typeof createSupabaseClient<Database>> | null = null;

/**
 * Creates or retrieves a Supabase client with the service-role key.
 * Used exclusively for server-side background engines, cron jobs, and email digests.
 * NEVER exposed to the browser.
 */
export function createServiceClient() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://mock.supabase.co";
  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "mock-service-role-key";

  if (!serviceClient) {
    serviceClient = createSupabaseClient<Database>(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return serviceClient;
}
