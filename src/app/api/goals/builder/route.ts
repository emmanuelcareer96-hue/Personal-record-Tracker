import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { checkUserEntitlement } from "@/lib/goals/entitlements";
import { buildCustomPlanTemplate } from "@/lib/goals/engine/custom-builder";
import { instantiateGoalPlan } from "@/lib/goals/engine/generator";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlement = await checkUserEntitlement(user.id);
  if (!entitlement.entitled) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const serviceClient = createServiceClient() as any;

  const { data: templates } = await serviceClient
    .from("plan_templates")
    .select("id, slug, title, description, is_system, owner_only, created_at")
    .order("created_at", { ascending: false });

  const { data: userPlans } = await serviceClient
    .from("goal_plans")
    .select("id, title, start_date, end_date, status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return NextResponse.json({
    templates: templates || [],
    plans: userPlans || [],
  });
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
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { title, vision, year = 2028, areaKey = "business", keyResults = [], milestones = [] } = body;

    if (!title || !vision) {
      return NextResponse.json({ error: "Title and Vision are required" }, { status: 400 });
    }

    const slug = `custom-${user.id.slice(0, 8)}-${year}-${Date.now()}`;
    const templateDef = buildCustomPlanTemplate({
      slug,
      title,
      vision,
      year: Number(year),
      ownerName: user.email || "Member",
      areaKey,
      keyResults: Array.isArray(keyResults) ? keyResults : [],
      milestones: Array.isArray(milestones) ? milestones : [],
    });

    const serviceClient = createServiceClient() as any;

    // 1. Save custom template
    await serviceClient.from("plan_templates").insert({
      slug,
      title,
      description: vision,
      is_system: false,
      owner_only: false,
      definition: templateDef,
      version: 1,
    });

    // 2. Instantiate plan for user
    const result = await instantiateGoalPlan(user.id, templateDef);

    return NextResponse.json({ success: true, result });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
