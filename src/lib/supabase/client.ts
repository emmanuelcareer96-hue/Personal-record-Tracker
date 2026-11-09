import { createBrowserClient } from "@supabase/ssr";
import { Database } from "@/types/database";

const DEFAULT_SUPABASE_URL = "https://qsssaoeuojdxioghjmyx.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_SxZP0-RDuAWfz_0kFcy3WQ_wW1QERY9";

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}
