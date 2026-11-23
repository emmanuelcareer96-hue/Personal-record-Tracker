import fs from "fs";
import path from "path";
import pg from "pg";
const { Client } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("DATABASE_URL is not set in environment.");
  process.exit(1);
}

const client = new Client({
  connectionString,
  ssl: { rejectUnauthorized: false }
});

async function run() {
  console.log("Connecting to PostgreSQL database...");
  await client.connect();
  console.log("Connected successfully!");

  const sqlPath = path.resolve("supabase/migrations/20261108000002_seed_default_categories_for_users.sql");
  const sql = fs.readFileSync(sqlPath, "utf-8");

  console.log("Running migration...");
  await client.query(sql);
  console.log("Migration executed successfully!");

  const res = await client.query("SELECT count(*) FROM public.categories;");
  console.log("Total categories in database:", res.rows[0].count);

  await client.end();
}

run().catch((err) => {
  console.error("Migration error:", err.message);
  process.exit(1);
});
