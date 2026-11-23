import fs from "fs";
import path from "path";
import pg from "pg";
const { Client } = pg;

const migrationFile = process.argv[2];

if (!migrationFile) {
  console.error("Usage: node --env-file=.env.local scripts/run_migration.mjs <migration_file_path>");
  process.exit(1);
}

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
  const fullPath = path.resolve(migrationFile);
  if (!fs.existsSync(fullPath)) {
    console.error(`Migration file not found: ${fullPath}`);
    process.exit(1);
  }

  const sql = fs.readFileSync(fullPath, "utf-8");
  console.log(`Connecting to database...`);
  await client.connect();

  console.log(`Applying migration: ${path.basename(fullPath)}...`);
  await client.query("BEGIN;");
  try {
    await client.query(sql);
    await client.query("COMMIT;");
    console.log(`Migration applied successfully!`);
  } catch (err) {
    await client.query("ROLLBACK;");
    console.error(`Migration failed and was rolled back:`, err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  console.error("Execution error:", err.message);
  process.exit(1);
});
