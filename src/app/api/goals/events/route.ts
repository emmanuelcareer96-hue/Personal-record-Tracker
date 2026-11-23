import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { checkUserEntitlement } from "@/lib/goals/entitlements";

export interface ProgressEventPayload {
  id?: string;
  occurrence_id?: string | null;
  plan_id?: string | null;
  key_result_id?: string | null;
  event_type: string;
  delta_value?: number;
  idempotency_key: string;
  metadata?: Record<string, any>;
  device_id?: string | null;
  occurred_at: string;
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
    const rawEvents: ProgressEventPayload[] = Array.isArray(body.events)
      ? body.events
      : body.event
      ? [body.event]
      : [];

    if (rawEvents.length === 0) {
      return NextResponse.json({ success: true, processed: 0, syncedIds: [] });
    }

    const serviceClient = createServiceClient() as any;
    const syncedIds: string[] = [];

    for (const evt of rawEvents) {
      if (!evt.idempotency_key) continue;

      // 1. Insert progress event with idempotency check
      const { error: insertError } = await serviceClient
        .from("progress_events")
        .upsert(
          {
            user_id: user.id,
            plan_id: evt.plan_id || null,
            occurrence_id: evt.occurrence_id || null,
            key_result_id: evt.key_result_id || null,
            event_type: evt.event_type,
            delta_value: evt.delta_value ?? 1,
            idempotency_key: evt.idempotency_key,
            metadata: evt.metadata || {},
            device_id: evt.device_id || null,
            occurred_at: evt.occurred_at || new Date().toISOString(),
          },
          { onConflict: "idempotency_key" }
        )
        .select("id")
        .maybeSingle();

      if (insertError) {
        console.warn("Event upsert error:", insertError.message);
      }

      // 2. If occurrence_id is present, update the occurrence state
      if (evt.occurrence_id) {
        const { data: occurrence } = await serviceClient
          .from("occurrences")
          .select("*")
          .eq("id", evt.occurrence_id)
          .eq("user_id", user.id)
          .maybeSingle();

        if (occurrence) {
          const delta = Number(evt.delta_value ?? 1);
          const newActual = Number(occurrence.actual_value || 0) + delta;
          const target = Number(occurrence.target_value || 1);

          const updates: Record<string, any> = {
            updated_at: new Date().toISOString(),
          };

          if (evt.event_type === "task_completed" || newActual >= target) {
            updates.status = "done";
            updates.actual_value = Math.max(newActual, target);
            updates.completed_at = evt.occurred_at || new Date().toISOString();
          } else if (evt.event_type === "task_started") {
            updates.status = "in_progress";
          } else if (evt.event_type === "task_skipped") {
            updates.status = "skipped";
            updates.skip_reason = evt.metadata?.reason || "Skipped by user";
          } else if (delta > 0) {
            updates.actual_value = newActual;
            if (newActual < target && occurrence.status === "pending") {
              updates.status = "in_progress";
            }
          }

          await serviceClient
            .from("occurrences")
            .update(updates)
            .eq("id", evt.occurrence_id)
            .eq("user_id", user.id);
        }
      }

      if (evt.id) {
        syncedIds.push(evt.id);
      }
    }

    return NextResponse.json({
      success: true,
      processed: rawEvents.length,
      syncedIds,
    });
  } catch (error: any) {
    console.error("Error processing progress events:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
