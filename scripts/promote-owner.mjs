import pg from "pg";
const { Client } = pg;

const ownerEmail = process.env.OWNER_EMAIL;
const connectionString = process.env.DATABASE_URL;

if (!ownerEmail) {
  console.error("[Promote Owner] Error: OWNER_EMAIL environment variable is not defined.");
  process.exit(1);
}

if (!connectionString) {
  console.error("[Promote Owner] Error: DATABASE_URL environment variable is not defined.");
  process.exit(1);
}

const client = new Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

async function run() {
  await client.connect();

  // 1. Check if user profile exists
  const checkRes = await client.query(
    "SELECT id, email, role FROM public.profiles WHERE LOWER(email) = LOWER($1);",
    [ownerEmail]
  );

  if (checkRes.rows.length === 0) {
    console.error(
      `[Promote Owner] Notice: User with email "${ownerEmail}" was not found in the database.`
    );
    console.error(
      `[Promote Owner] Please register this account first through the app signup page (/register), then re-run this script.`
    );
    await client.end();
    process.exit(1);
  }

  const user = checkRes.rows[0];

  // 2. Promote to owner role
  await client.query(
    "UPDATE public.profiles SET role = 'owner', updated_at = now() WHERE id = $1;",
    [user.id]
  );

  // 3. Upsert permanent entitlement for goals_command_center
  await client.query(
    `INSERT INTO public.entitlements (user_id, feature, is_enabled, granted_by, expires_at, updated_at)
     VALUES ($1, 'goals_command_center', true, 'owner_override', NULL, now())
     ON CONFLICT (user_id, feature)
     DO UPDATE SET is_enabled = true, granted_by = 'owner_override', expires_at = NULL, updated_at = now();`,
    [user.id]
  );

  // 4. Log audit record
  await client.query(
    `INSERT INTO public.audit_log (user_id, action, details)
     VALUES ($1, 'role.promoted_to_owner', $2);`,
    [user.id, JSON.stringify({ email: ownerEmail, granted_feature: "goals_command_center" })]
  );

  console.log(
    `[Promote Owner] Success: User "${ownerEmail}" has been promoted to "owner" with perpetual Goals Command Center entitlement.`
  );

  await client.end();
}

run().catch((err) => {
  console.error("[Promote Owner] Unexpected error:", err.message);
  process.exit(1);
});
