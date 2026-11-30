import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { checkUserEntitlement } from "@/lib/goals/entitlements";
import {
  compileMetricsSnapshot,
  calculateAverageAreaScore,
  DEFAULT_ACCOUNTABILITY_RECIPIENTS,
} from "@/lib/goals/engine/reviews";
import { getLocalDateString } from "@/lib/goals/engine/dates";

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
  const todayStr = getLocalDateString();
  const periodStart = searchParams.get("periodStart") || todayStr;
  const periodEnd = searchParams.get("periodEnd") || todayStr;

  const serviceClient = createServiceClient() as any;

  try {
    // 1. Ensure default accountability recipients exist for owner/user
    let { data: recipients } = await serviceClient
      .from("accountability_recipients")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (!recipients || recipients.length === 0) {
      const toInsert = DEFAULT_ACCOUNTABILITY_RECIPIENTS.map((r) => ({
        user_id: user.id,
        name: r.name,
        role: r.role,
        cadence: r.cadence,
        is_active: true,
      }));
      const { data: seeded } = await serviceClient
        .from("accountability_recipients")
        .insert(toInsert)
        .select("*");
      recipients = seeded || [];
    }

    // 2. Fetch existing reviews
    const { data: reviews } = await serviceClient
      .from("reviews")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30);

    // 3. Compile pre-filled metrics snapshot
    const snapshot = await compileMetricsSnapshot(user.id, periodStart, periodEnd);

    return NextResponse.json({
      reviews: reviews || [],
      recipients,
      snapshot,
    });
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
    const {
      review_type,
      period_start,
      period_end,
      scores_by_area,
      metrics_snapshot,
      tomorrow_top_3,
      wins,
      misses,
      lessons,
      adjustments,
    } = body;

    if (!review_type || !period_start || !period_end) {
      return NextResponse.json({ error: "Missing required review fields" }, { status: 400 });
    }

    const serviceClient = createServiceClient() as any;

    const { data: plan } = await serviceClient
      .from("goal_plans")
      .select("id")
      .eq("user_id", user.id)
      .eq("status", "active")
      .limit(1)
      .maybeSingle();

    const overallScore = scores_by_area
      ? calculateAverageAreaScore(scores_by_area)
      : 0;

    const nowIso = new Date().toISOString();

    const { data: created, error } = await serviceClient
      .from("reviews")
      .insert({
        user_id: user.id,
        plan_id: plan?.id || null,
        review_type,
        period_start,
        period_end,
        score_out_of_10: overallScore,
        scores_by_area: scores_by_area || {},
        metrics_snapshot: metrics_snapshot || {},
        tomorrow_top_3: Array.isArray(tomorrow_top_3) ? tomorrow_top_3 : [],
        wins: wins || "",
        misses: misses || "",
        lessons: lessons || "",
        adjustments: adjustments || "",
        status: "completed",
        completed_at: nowIso,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, review: created });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
