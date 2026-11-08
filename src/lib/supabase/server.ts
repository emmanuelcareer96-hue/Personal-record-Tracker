import { createServerClient as createServerClientSSR } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Database } from "@/types/database";
import { isDemoAccessAllowed } from "@/lib/security/demo";

interface CookieToSet {
  name: string;
  value: string;
  options?: Record<string, unknown>;
}

export const DEMO_USER_ID = "d0000000-0000-0000-0000-000000000001";
export const DEMO_USER = {
  id: DEMO_USER_ID,
  email: "demo@example.com",
  user_metadata: {
    timezone: "America/New_York",
    currency: "USD",
    week_start_day: 1,
  },
  app_metadata: {},
  aud: "authenticated",
  created_at: "2026-11-01T00:00:00Z",
};

export async function createClient() {
  const cookieStore = await cookies();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://mock.supabase.co";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "mock-anon-key";
  const isDemo = isDemoAccessAllowed(cookieStore.get("demo_user")?.value);

  const client = createServerClientSSR<Database>(supabaseUrl, supabaseAnonKey, {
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
          // If connection attempt encounters a cold network handshake timeout, retry once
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

  // If in demo mode and no real Supabase user exists, provide demo user session
  if (isDemo) {
    const originalGetUser = client.auth.getUser.bind(client.auth);
    client.auth.getUser = async (jwt?: string) => {
      try {
        const res = await originalGetUser(jwt);
        if (res.data?.user) return res;
      } catch {
        // Fallback to demo user
      }
      return {
        data: { user: DEMO_USER as any },
        error: null,
      };
    };
  }

  return client;
}

// Export both names for convenience and clarity
export const createServerClient = createClient;
