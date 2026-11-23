import { NextRequest, NextResponse } from "next/server";
import { verifyCronAuthorization } from "@/lib/security/cron-auth";
import { createServiceClient } from "@/lib/supabase/service";
import { processMidnightCutoffForDate } from "@/lib/goals/engine/carryover";
import { getLocalDateString } from "@/lib/goals/engine/dates";

export async function GET(request: NextRequest) {
  // Allow if cron header verified or if authenticated owner/admin
  const isCronAuth = verifyCronAuthorization(request);

  if (!isCronAuth) {
    return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const targetDate = searchParams.get("date");
  const specificUserId = searchParams.get("userId");

  const supabase = createServiceClient() as any;

  try {
    // 1. Determine cutoff date (defaults to yesterday if not supplied)
    const todayStr = getLocalDateString();
    let cutoffDate = targetDate;
    const nextDate = todayStr;

    if (!cutoffDate) {
      const today = new Date();
      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
      cutoffDate = getLocalDateString(yesterday);
    }

    // 2. Fetch users with active goal plans
    let query = supabase.from("goal_plans").select("user_id").eq("status", "active");
    if (specificUserId) {
      query = query.eq("user_id", specificUserId);
    }

    const { data: activePlans, error: plansError } = await query;

    if (plansError) {
      throw new Error(`Failed to query active plans: ${plansError.message}`);
    }

    const userIds: string[] = Array.from(new Set((activePlans || []).map((p: any) => p.user_id)));

    let totalProcessed = 0;
    let totalCarryovers = 0;
    let totalAlerts = 0;

    for (const uId of userIds) {
      const res = await processMidnightCutoffForDate(uId, cutoffDate, nextDate);
      totalProcessed += res.processedCount;
      totalCarryovers += res.carryoversCreated;
      totalAlerts += res.alertsCreated;
    }

    return NextResponse.json({
      success: true,
      cutoffDate,
      nextDate,
      usersProcessed: userIds.length,
      totalProcessed,
      totalCarryovers,
      totalAlerts,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("Goals EOD processing error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
