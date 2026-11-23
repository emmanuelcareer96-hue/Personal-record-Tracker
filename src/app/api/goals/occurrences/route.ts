import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { checkUserEntitlement } from "@/lib/goals/entitlements";
import { getOrCreateOccurrencesForDate } from "@/lib/goals/engine/occurrences";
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
    const result = await getOrCreateOccurrencesForDate(user.id, targetDate);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error fetching/generating occurrences:", error);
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
    const { id, status, actual_value, skip_reason, completed_at } = body;

    if (!id) {
      return NextResponse.json({ error: "Missing occurrence id" }, { status: 400 });
    }

    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (status !== undefined) {
      updates.status = status;
      if (status === "done" && !completed_at) {
        updates.completed_at = new Date().toISOString();
      }
    }
    if (actual_value !== undefined) {
      updates.actual_value = actual_value;
    }
    if (skip_reason !== undefined) {
      updates.skip_reason = skip_reason;
    }
    if (completed_at !== undefined) {
      updates.completed_at = completed_at;
    }

    const serviceClient = createServiceClient() as any;
    const { data: updated, error } = await serviceClient
      .from("occurrences")
      .update(updates)
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, occurrence: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
