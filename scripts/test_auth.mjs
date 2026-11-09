import { createClient } from "@supabase/supabase-js";
import fs from "fs";

// Parse .env.local manually
const envContent = fs.readFileSync(".env.local", "utf-8");
const env = {};
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const idx = trimmed.indexOf("=");
  if (idx !== -1) {
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    env[key] = val;
  }
}

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

console.log("Testing Supabase connection with:");
console.log("URL:", url);

async function test() {
  console.log("\nPinging Supabase Auth Health with raw fetch...");
  try {
    const res = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: key }
    });
    console.log("Auth health status:", res.status, res.statusText);
    const text = await res.text();
    console.log("Auth health body:", text);
  } catch (err) {
    console.error("Health fetch error:", err);
  }

  console.log("\nPinging Supabase Auth sign-in with raw fetch...");
  try {
    const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: key,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: "test@example.com",
        password: "password123"
      })
    });
    console.log("Raw sign in status:", res.status, res.statusText);
    const body = await res.text();
    console.log("Raw sign in response:", body);
  } catch (err) {
    console.error("Raw sign in error:", err);
  }
}

test();
