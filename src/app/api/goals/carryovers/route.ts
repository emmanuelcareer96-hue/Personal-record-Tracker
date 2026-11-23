import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { checkUserEntitlement } from "@/lib/goals/entitlements";
import { getActiveCarryoversAndAlerts } from "@/lib/goals/engine/carryover";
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
  const targetDate = searchParams.get("date") || getLocalDateString();

  try {
    const data = await getActiveCarryoversAndAlerts(user.id, targetDate);
    return NextResponse.json(data);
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

  try {
    const body = await request.json();
    const { alertId } = body;

    if (!alertId) {
      return NextResponse.json({ error: "Missing alertId" }, { status: 400 });
    }

    const serviceClient = createServiceClient() as any;
    const { error } = await serviceClient
      .from("risk_alerts")
      .update({
        is_dismissed: true,
        dismissed_at: new Date().toISOString(),
      })
      .eq("id", alertId)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
