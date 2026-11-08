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

  const sqlPath = path.resolve("supabase/migrations/20261108000001_add_billing_and_trial.sql");
  const sql = fs.readFileSync(sqlPath, "utf-8");

  console.log("Running migration 20261108000001_add_billing_and_trial.sql...");
  await client.query(sql);
  console.log("Migration executed successfully!");

  // Verify columns on public.profiles
  const res = await client.query(`
    SELECT column_name, data_type, column_default 
    FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name IN ('subscription_status', 'trial_ends_at', 'customer_id', 'subscription_id', 'plan_id');
  `);
  console.log("Verified columns in public.profiles:", res.rows);

  await client.end();
}

run().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
