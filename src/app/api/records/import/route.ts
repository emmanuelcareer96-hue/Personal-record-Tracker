import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getUserProfile } from "@/lib/services/records";
import { getLocalDateStr } from "@/lib/utils/dates";

const importRecordSchema = z.object({
  type: z.enum(["task", "habit", "time", "money", "journal"]),
  title: z.string().min(1, "Title is required").max(255),
  occurred_at: z.string().min(1, "Occurred date is required"),
  numeric_value: z.number().nonnegative().nullable().optional(),
  unit: z.string().max(50).nullable().optional(),
  status: z.enum(["todo", "doing", "done"]).nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),
});

const importPayloadSchema = z.object({
  records: z.array(importRecordSchema).min(1, "At least one record is required").max(500, "Maximum 500 records per import batch"),
});

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = importPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid import data" },
        { status: 400 }
      );
    }

    const profile = await getUserProfile(user.id);
    const timezone = profile.timezone || "UTC";

    // Prepare records for batch insertion
    const recordsToInsert = parsed.data.records.map((r) => {
      let isoDate = r.occurred_at;
      if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
        isoDate = `${isoDate}T12:00:00.000Z`;
      }

      return {
        user_id: user.id,
        type: r.type,
        title: r.title.trim(),
        occurred_at: isoDate,
        numeric_value: r.numeric_value ?? null,
        unit: r.unit ?? null,
        status: r.status ?? (r.type === "task" ? "todo" : null),
        category_id: r.category_id ?? null,
      };
    });

    const { data: inserted, error: insertError } = await (supabase
      .from("records") as any)
      .insert(recordsToInsert)
      .select("id, occurred_at");

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 400 });
    }

    // Trigger rollup recomputation for affected unique dates
    const uniqueDates = new Set<string>();
    recordsToInsert.forEach((r) => {
      const d = getLocalDateStr(r.occurred_at, timezone);
      if (d) uniqueDates.add(d);
    });

    for (const d of uniqueDates) {
      try {
        await (supabase.rpc as any)("compute_user_rollups", {
          p_user_id: user.id,
          p_target_date: d,
        });
      } catch {
        // Non-blocking background rollup calculation
      }
    }

    return NextResponse.json({
      success: true,
      count: inserted?.length || recordsToInsert.length,
      message: `Successfully imported ${inserted?.length || recordsToInsert.length} records.`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to import records." },
      { status: 500 }
    );
  }
}
