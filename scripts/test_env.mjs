import fs from "fs";

// Load .env.local into process.env if needed
const envContent = fs.readFileSync(".env.local", "utf-8");
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const idx = trimmed.indexOf("=");
  if (idx !== -1) {
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    process.env[key] = val;
  }
}

console.log("process.env.NEXT_PUBLIC_SUPABASE_URL =", process.env.NEXT_PUBLIC_SUPABASE_URL);
console.log("process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY starts with =", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.slice(0, 15));
console.log("process.env.SUPABASE_SERVICE_ROLE_KEY starts with =", process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 15));
