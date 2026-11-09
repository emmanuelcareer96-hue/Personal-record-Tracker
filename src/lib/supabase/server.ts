import { createServerClient as createServerClientSSR } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Database } from "@/types/database";

interface CookieToSet {
  name: string;
  value: string;
  options?: Record<string, unknown>;
}

const DEFAULT_SUPABASE_URL = "https://qsssaoeuojdxioghjmyx.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_SxZP0-RDuAWfz_0kFcy3WQ_wW1QERY9";

export async function createClient() {
  const cookieStore = await cookies();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

  return createServerClientSSR<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options as any)
          );
        } catch {
          // Can be ignored if middleware handles refreshing
        }
      },
    },
    global: {
      fetch: async (url: RequestInfo | URL, options?: RequestInit) => {
        try {
          return await fetch(url, options);
        } catch (err: any) {
          // Retry once on transient connect timeout
          if (
            err?.name === "ConnectTimeoutError" ||
            err?.code === "UND_ERR_CONNECT_TIMEOUT" ||
            err?.message?.includes("fetch failed")
          ) {
            return await fetch(url, options);
          }
          throw err;
        }
      },
    },
  });
}

// Export both names for convenience and clarity
export const createServerClient = createClient;
