import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { checkUserEntitlement } from "@/lib/goals/entitlements";
import { scheduleNotificationsForOccurrences } from "@/lib/goals/notifications/scheduler";

export async function GET(_request: NextRequest) {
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

  const serviceClient = createServiceClient() as any;

  try {
    // Fetch upcoming notifications for next 24 hours
    const nowIso = new Date().toISOString();
    const future24hIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const { data: schedule } = await serviceClient
      .from("notification_schedule")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .gte("scheduled_for", nowIso)
      .lte("scheduled_for", future24hIso)
      .order("scheduled_for", { ascending: true });

    const { data: preferences } = await serviceClient
      .from("notification_preferences")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    return NextResponse.json({
      schedule: schedule || [],
      preferences: preferences || {
        sound_enabled: true,
        voice_enabled: true,
        voice_pitch: 1.0,
        voice_rate: 1.0,
      },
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
    const { action, preferences, occurrences } = body;

    const serviceClient = createServiceClient() as any;

    if (action === "update_preferences") {
      const { data, error } = await serviceClient
        .from("notification_preferences")
        .upsert({
          user_id: user.id,
          ...preferences,
          updated_at: new Date().toISOString(),
        })
        .select("*")
        .single();

      if (error) throw error;
      return NextResponse.json({ success: true, preferences: data });
    }

    if (action === "schedule_occurrences" && Array.isArray(occurrences)) {
      const scheduledCount = await scheduleNotificationsForOccurrences(user.id, occurrences);
      return NextResponse.json({ success: true, scheduledCount });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
