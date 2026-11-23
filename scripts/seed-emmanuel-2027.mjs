import pg from "pg";
const { Client } = pg;
import { EMMANUEL_2027_TEMPLATE } from "../src/lib/goals/templates/emmanuel-2027.js";

const connectionString = process.env.DATABASE_URL;
const ownerEmail = process.env.OWNER_EMAIL;

if (!connectionString) {
  console.error("[Seed 2027] Error: DATABASE_URL is not set.");
  process.exit(1);
}

const client = new Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

async function run() {
  await client.connect();
  console.log("[Seed 2027] Connected to database.");

  // 1. Seed Plan Template into public.plan_templates
  const templateRes = await client.query(
    `INSERT INTO public.plan_templates (slug, title, description, is_system, owner_only, definition, version, updated_at)
     VALUES ($1, $2, $3, true, true, $4, 1, now())
     ON CONFLICT (slug)
     DO UPDATE SET title = EXCLUDED.title, definition = EXCLUDED.definition, updated_at = now()
     RETURNING id;`,
    [
      EMMANUEL_2027_TEMPLATE.slug,
      EMMANUEL_2027_TEMPLATE.title,
      EMMANUEL_2027_TEMPLATE.vision,
      JSON.stringify(EMMANUEL_2027_TEMPLATE),
    ]
  );

  const templateId = templateRes.rows[0].id;
  console.log(`[Seed 2027] Template "${EMMANUEL_2027_TEMPLATE.slug}" seeded (ID: ${templateId}).`);

  // 2. Check if owner exists to instantiate the active plan
  if (ownerEmail) {
    const userRes = await client.query(
      "SELECT id FROM public.profiles WHERE LOWER(email) = LOWER($1);",
      [ownerEmail]
    );

    if (userRes.rows.length > 0) {
      const userId = userRes.rows[0].id;
      console.log(`[Seed 2027] Instantiating 2027 Goal Plan for owner (ID: ${userId})...`);

      // Upsert goal plan
      const planRes = await client.query(
        `INSERT INTO public.goal_plans (user_id, template_id, title, vision_statement, start_date, end_date, status, timezone, commitment_signature, commitment_signed_at, config)
         VALUES ($1, $2, $3, $4, $5, $6, 'active', 'Africa/Lagos', $7, now(), $8)
         ON CONFLICT (id) DO NOTHING
         RETURNING id;`,
        [
          userId,
          templateId,
          EMMANUEL_2027_TEMPLATE.title,
          EMMANUEL_2027_TEMPLATE.vision,
          EMMANUEL_2027_TEMPLATE.startDate,
          EMMANUEL_2027_TEMPLATE.endDate,
          EMMANUEL_2027_TEMPLATE.ownerInfo.name,
          JSON.stringify({
            sponsor: EMMANUEL_2027_TEMPLATE.ownerInfo.sponsor,
            upline: EMMANUEL_2027_TEMPLATE.ownerInfo.upline,
            uplineDirector: EMMANUEL_2027_TEMPLATE.ownerInfo.uplineDirector,
            finalRank: EMMANUEL_2027_TEMPLATE.ownerInfo.finalRank,
            launchWeekend: EMMANUEL_2027_TEMPLATE.launchWeekend,
            eventPlan: EMMANUEL_2027_TEMPLATE.eventPlan,
          }),
        ]
      );

      console.log(`[Seed 2027] Goal plan verified for owner.`);
    } else {
      console.log(`[Seed 2027] Owner (${ownerEmail}) not yet registered. Template is ready and will instantiate upon registration.`);
    }
  }

  await client.end();
  console.log("[Seed 2027] Completed successfully.");
}

run().catch((err) => {
  console.error("[Seed 2027] Execution error:", err.message);
  process.exit(1);
});
