import { NextRequest, NextResponse } from "next/server";
import { verifyCronAuthorization } from "@/lib/security/cron-auth";
import { createServiceClient } from "@/lib/supabase/service";

export async function GET(request: NextRequest) {
  // Allow if cron authorization header is valid or authorized service
  const isAuthorized = verifyCronAuthorization(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
  }

  const supabase = createServiceClient() as any;
  const nowIso = new Date().toISOString();

  try {
    // 1. Fetch pending notifications due for delivery
    const { data: pendingJobs, error: fetchError } = await supabase
      .from("notification_schedule")
      .select("*")
      .eq("status", "pending")
      .lte("scheduled_for", nowIso)
      .limit(50);

    if (fetchError) {
      throw new Error(`Failed to fetch pending notifications: ${fetchError.message}`);
    }

    if (!pendingJobs || pendingJobs.length === 0) {
      return NextResponse.json({
        success: true,
        dispatchedCount: 0,
        timestamp: nowIso,
      });
    }

    const dispatchedIds: string[] = [];
    const logEntries: any[] = [];

    for (const job of pendingJobs) {
      dispatchedIds.push(job.id);
      logEntries.push({
        schedule_id: job.id,
        user_id: job.user_id,
        channel: job.channel,
        status: "delivered",
        attempt_count: 1,
        dispatched_at: nowIso,
      });
    }

    // 2. Mark dispatched
    await supabase
      .from("notification_schedule")
      .update({ status: "dispatched" })
      .in("id", dispatchedIds);

    // 3. Insert logs
    if (logEntries.length > 0) {
      await supabase.from("notification_log").insert(logEntries);
    }

    return NextResponse.json({
      success: true,
      dispatchedCount: dispatchedIds.length,
      timestamp: nowIso,
    });
  } catch (error: any) {
    console.error("Dispatcher error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
