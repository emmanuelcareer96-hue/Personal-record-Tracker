import fs from "fs";
import path from "path";
import pg from "pg";
const { Client } = pg;

const client = new Client({
  host: "aws-1-eu-central-1.pooler.supabase.com",
  port: 5432,
  user: "postgres.qsssaoeuojdxioghjmyx",
  password: "631113@Me.com",
  database: "postgres",
  ssl: { rejectUnauthorized: false }
});

async function run() {
  console.log("Connecting to PostgreSQL database...");
  await client.connect();
  console.log("Connected successfully!");

  const sqlPath = path.resolve("supabase/migrations/20261108000002_seed_default_categories_for_users.sql");
  const sql = fs.readFileSync(sqlPath, "utf-8");

  console.log("Running migration 20261108000002_seed_default_categories_for_users.sql...");
  await client.query(sql);
  console.log("Migration executed successfully!");

  // Verify categories
  const res = await client.query("SELECT count(*) FROM public.categories;");
  console.log("Total categories in database:", res.rows[0].count);

  await client.end();
}

run().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
