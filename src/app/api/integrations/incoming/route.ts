import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { z } from "zod";
import { getLocalDateStr } from "@/lib/utils/dates";
import { dispatchWebhooks } from "@/lib/integrations/webhook-dispatcher";

const InboundPayloadSchema = z.object({
  type: z.enum(["task", "habit", "time", "money", "journal"]),
  title: z.string().min(1).max(255),
  numeric_value: z.number().nullable().optional(),
  unit: z.string().nullable().optional(),
  occurred_at: z.string().optional(),
  category: z.string().optional(),
  workspace_id: z.string().uuid().optional(),
  status: z.enum(["todo", "doing", "done"]).optional(),
  payload: z.record(z.any()).optional(),
});

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate API Key
    const authHeader = req.headers.get("authorization");
    const customHeader = req.headers.get("x-api-key");
    const urlKey = req.nextUrl.searchParams.get("api_key");

    let apiKey = customHeader || urlKey;
    if (!apiKey && authHeader && authHeader.startsWith("Bearer ")) {
      apiKey = authHeader.slice(7).trim();
    }

    if (!apiKey || apiKey.length < 16) {
      return NextResponse.json(
        { error: "Unauthorized: Missing or invalid API key" },
        { status: 401 }
      );
    }

    const supabase = createServiceClient();

    const { data: profile, error: profileError } = await (supabase
      .from("profiles") as any)
      .select("id, timezone")
      .eq("api_key", apiKey)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "Unauthorized: Invalid API key" },
        { status: 401 }
      );
    }

    // 2. Parse & Validate Payload
    const body = await req.json();
    const parsed = InboundPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const item = parsed.data;
    const occurredAt = item.occurred_at || new Date().toISOString();

    // 3. Category handling
    let categoryId: string | null = null;
    if (item.category) {
      const catName = item.category.trim();
      const { data: existingCat } = await (supabase
        .from("categories") as any)
        .select("id")
        .eq("user_id", (profile as any).id)
        .eq("type", item.type)
        .ilike("name", catName)
        .maybeSingle();

      if (existingCat) {
        categoryId = (existingCat as any).id;
      } else {
        const { data: newCat } = await (supabase
          .from("categories") as any)
          .insert({
            user_id: (profile as any).id,
            workspace_id: item.workspace_id || null,
            type: item.type,
            name: catName,
            color: "#6366F1",
          })
          .select("id")
          .single();

        if (newCat) categoryId = (newCat as any).id;
      }
    }

    // 4. Insert Record
    const recordPayload = {
      user_id: (profile as any).id,
      workspace_id: item.workspace_id || null,
      type: item.type,
      category_id: categoryId,
      occurred_at: occurredAt,
      title: item.title,
      numeric_value: item.numeric_value ?? null,
      unit: item.unit ?? null,
      status: item.status || (item.type === "task" ? "done" : null),
      payload: item.payload || { source: "incoming_webhook" },
    };

    const { data: inserted, error: insertError } = await supabase
      .from("records")
      .insert(recordPayload as any)
      .select()
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    // 5. Trigger Rollups
    const dateStr = getLocalDateStr(occurredAt);
    try {
      await (supabase.rpc as any)("recompute_summaries_from", {
        p_user_id: (profile as any).id,
        p_start_date: dateStr,
      });
    } catch {
      // non-blocking
    }

    // 6. Trigger outbound webhooks
    dispatchWebhooks((profile as any).id, "record.created", inserted).catch(() => {});

    return NextResponse.json({
      success: true,
      message: "Record created successfully",
      record: inserted,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to process incoming record" },
      { status: 500 }
    );
  }
}
