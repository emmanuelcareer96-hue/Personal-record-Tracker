import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { checkUserEntitlement } from "@/lib/goals/entitlements";

const ALLOWED_TABLES = new Set([
  "prospects",
  "team_members",
  "income_entries",
  "bible_progress",
  "reading_logs",
  "health_logs",
  "material_goals",
  "event_tasks",
  "milestones",
]);

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlement = await checkUserEntitlement(user.id);
  if (!entitlement.entitled) {
    return NextResponse.json(
      { error: "Forbidden: Goals Command Center entitlement required" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const entity = searchParams.get("entity");

  if (!entity || !ALLOWED_TABLES.has(entity)) {
    return NextResponse.json({ error: "Invalid domain entity" }, { status: 400 });
  }

  const serviceClient = createServiceClient() as any;

  try {
    const { data, error } = await serviceClient
      .from(entity)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({ items: data || [] });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlement = await checkUserEntitlement(user.id);
  if (!entitlement.entitled) {
    return NextResponse.json(
      { error: "Forbidden: Goals Command Center entitlement required" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const { entity, payload } = body;

    if (!entity || !ALLOWED_TABLES.has(entity) || !payload) {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const serviceClient = createServiceClient() as any;

    // Fetch active plan_id if missing
    let planId = payload.plan_id;
    if (!planId) {
      const { data: plan } = await serviceClient
        .from("goal_plans")
        .select("id")
        .eq("user_id", user.id)
        .eq("status", "active")
        .limit(1)
        .maybeSingle();
      planId = plan?.id || null;
    }

    const record = {
      ...payload,
      user_id: user.id,
      plan_id: planId,
    };

    const upsertOptions =
      entity === "bible_progress"
        ? { onConflict: "user_id,book_name" }
        : entity === "health_logs"
        ? { onConflict: "user_id,log_date" }
        : undefined;

    const query = upsertOptions
      ? serviceClient.from(entity).upsert(record, upsertOptions)
      : serviceClient.from(entity).insert(record);

    const { data, error } = await query.select("*").single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, item: data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlement = await checkUserEntitlement(user.id);
  if (!entitlement.entitled) {
    return NextResponse.json(
      { error: "Forbidden: Goals Command Center entitlement required" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const { entity, id, updates } = body;

    if (!entity || !ALLOWED_TABLES.has(entity) || !id || !updates) {
      return NextResponse.json({ error: "Invalid update request" }, { status: 400 });
    }

    const serviceClient = createServiceClient() as any;
    const { data, error } = await serviceClient
      .from(entity)
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, item: data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
