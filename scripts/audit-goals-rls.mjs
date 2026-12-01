import pg from "pg";
const { Client } = pg;

const GOALS_TABLES = [
  "entitlements",
  "audit_log",
  "plan_templates",
  "goal_plans",
  "goal_areas",
  "objectives",
  "key_results",
  "milestones",
  "goal_schedule_rules",
  "occurrences",
  "progress_events",
  "carryovers",
  "risk_alerts",
  "notification_schedule",
  "notification_log",
  "push_subscriptions",
  "notification_preferences",
  "prospects",
  "team_members",
  "income_entries",
  "bible_progress",
  "reading_logs",
  "health_logs",
  "material_goals",
  "event_tasks",
  "reviews",
  "accountability_recipients",
  "report_deliveries",
  "registered_devices",
];

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is missing from environment.");
    process.exit(1);
  }

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  console.log("Connected to PostgreSQL for RLS & Security Audit...");

  try {
    // 1. Check RLS enabled on all 29 Goals tables
    const rlsRes = await client.query(
      `SELECT relname, relrowsecurity
       FROM pg_class
       JOIN pg_namespace ON pg_namespace.oid = pg_class.relnamespace
       WHERE nspname = 'public' AND relname = ANY($1::text[])`,
      [GOALS_TABLES]
    );

    const statusMap = new Map(rlsRes.rows.map((r) => [r.relname, r.relrowsecurity]));
    const failures = [];

    for (const table of GOALS_TABLES) {
      if (statusMap.get(table) !== true) {
        failures.push(table);
      }
    }

    if (failures.length > 0) {
      console.error("RLS NOT ENABLED ON TABLES:", failures);
      process.exit(1);
    }
    console.log(`PASS: All ${GOALS_TABLES.length} Goals Command Center tables have RLS enabled.`);

    // 2. Verify owner entitlement evaluates TRUE
    const ownerRes = await client.query(
      `SELECT id, email, public.has_entitlement(id, 'goals_command_center') AS entitled
       FROM public.profiles
       WHERE role = 'owner'
       LIMIT 1`
    );

    if (ownerRes.rows.length > 0) {
      const owner = ownerRes.rows[0];
      if (owner.entitled !== true) {
        console.error("FAIL: Owner entitlement returned false!");
        process.exit(1);
      }
      console.log(`PASS: Owner (${owner.email}) entitlement check returned TRUE.`);
    } else {
      console.log("INFO: No owner profile row yet; skipping live owner check.");
    }

    // 3. Penetration check: unentitled synthetic user cannot read goal_plans or occurrences
    const fakeUserId = "00000000-0000-0000-0000-000000009999";
    await client.query("BEGIN");
    await client.query(`SET LOCAL ROLE authenticated`);
    await client.query(
      `SELECT set_config('request.jwt.claim.sub', $1, true)`,
      [fakeUserId]
    );
    await client.query(
      `SELECT set_config('request.jwt.claims', $1, true)`,
      [JSON.stringify({ sub: fakeUserId, role: "authenticated" })]
    );

    const entCheck = await client.query(
      `SELECT public.has_entitlement($1::uuid, 'goals_command_center') AS entitled`,
      [fakeUserId]
    );
    if (entCheck.rows[0].entitled !== false) {
      throw new Error("FAIL: Unentitled synthetic user received entitlement!");
    }

    const plansLeak = await client.query(`SELECT count(*)::int AS cnt FROM public.goal_plans`);
    const occLeak = await client.query(`SELECT count(*)::int AS cnt FROM public.occurrences`);
    await client.query("ROLLBACK");

    if (plansLeak.rows[0].cnt !== 0 || occLeak.rows[0].cnt !== 0) {
      throw new Error("FAIL: Cross-tenant data leak detected under RLS!");
    }

    console.log("PASS: Unentitled synthetic user penetration test passed (0 rows leaked, has_entitlement = false).");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Audit failed:", err);
  process.exit(1);
});
