import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { checkUserEntitlement } from "@/lib/goals/entitlements";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlement = await checkUserEntitlement(user.id);
  if (!entitlement.entitled || (entitlement.role !== "owner" && entitlement.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden: Owner/Admin role required" }, { status: 403 });
  }

  const serviceClient = createServiceClient() as any;

  try {
    const [
      { data: logs },
      { count: pendingJobsCount },
      { data: auditLogs },
      { data: entitlements },
      { data: profiles },
    ] = await Promise.all([
      serviceClient
        .from("notification_log")
        .select("*")
        .order("dispatched_at", { ascending: false })
        .limit(50),
      serviceClient
        .from("notification_schedule")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending"),
      serviceClient
        .from("audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30),
      serviceClient
        .from("entitlements")
        .select("*")
        .order("created_at", { ascending: false }),
      serviceClient
        .from("profiles")
        .select("id, email, role, subscription_status, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const logList = logs || [];
    const deliveredCount = logList.filter((l: any) => l.status === "delivered").length;
    const failedCount = logList.filter((l: any) => l.status !== "delivered").length;

    return NextResponse.json({
      metrics: {
        totalProfiles: (profiles || []).length,
        activeEntitlements: (entitlements || []).filter((e: any) => e.is_enabled).length,
        pendingNotifications: pendingJobsCount || 0,
        deliveredCount,
        failedCount,
        deliveryRatePercent:
          logList.length > 0 ? Math.round((deliveredCount / logList.length) * 100) : 100,
      },
      recentLogs: logList.slice(0, 15),
      auditLogs: auditLogs || [],
      profiles: profiles || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
