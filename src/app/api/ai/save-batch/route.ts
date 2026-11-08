import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { getLocalDateStr } from "@/lib/utils/dates";

const RecordItemSchema = z.object({
  type: z.enum(["task", "habit", "time", "money", "journal"]),
  occurred_at: z.string(),
  title: z.string().min(1).max(255),
  numeric_value: z.number().nullable().optional(),
  unit: z.string().nullable().optional(),
  category_name: z.string().nullable().optional(),
  workspace_id: z.string().uuid().nullable().optional(),
});

const SaveBatchSchema = z.object({
  records: z.array(RecordItemSchema).min(1).max(50),
});

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = SaveBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const items = parsed.data.records;

    // Fetch existing categories for user
    const { data: existingCategories } = await (supabase
      .from("categories") as any)
      .select("id, name, type")
      .eq("user_id", user.id);

    const categoryMap = new Map<string, string>();
    if (existingCategories) {
      for (const cat of existingCategories as any[]) {
        categoryMap.set(`${cat.type}:${cat.name.toLowerCase()}`, cat.id);
      }
    }

    // Insert any missing categories needed
    const recordsToInsert = [];
    let earliestDate = "9999-12-31";

    for (const item of items) {
      let categoryId: string | null = null;
      const catName = item.category_name?.trim();

      if (catName) {
        const key = `${item.type}:${catName.toLowerCase()}`;
        if (categoryMap.has(key)) {
          categoryId = categoryMap.get(key)!;
        } else {
          // Create new category
          const { data: newCat } = await (supabase
            .from("categories") as any)
            .insert({
              user_id: user.id,
              workspace_id: item.workspace_id || null,
              type: item.type,
              name: catName,
              color: "#6366F1",
            })
            .select("id")
            .single();

          if (newCat) {
            categoryId = (newCat as any).id;
            categoryMap.set(key, (newCat as any).id);
          }
        }
      }

      const dateStr = getLocalDateStr(item.occurred_at);
      if (dateStr < earliestDate) {
        earliestDate = dateStr;
      }

      recordsToInsert.push({
        user_id: user.id,
        workspace_id: item.workspace_id || null,
        type: item.type,
        category_id: categoryId,
        occurred_at: item.occurred_at,
        title: item.title,
        numeric_value: item.numeric_value ?? null,
        unit: item.unit ?? null,
        status: item.type === "task" ? "done" : null,
        payload: {},
      });
    }

    const { data: insertedRecords, error: insertError } = await supabase
      .from("records")
      .insert(recordsToInsert as any)
      .select();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    // Trigger rollup recalculation from earliest affected date
    if (earliestDate !== "9999-12-31") {
      try {
        await (supabase.rpc as any)("recompute_summaries_from", {
          p_user_id: user.id,
          p_start_date: earliestDate,
        });
      } catch {
        // Rollup error is non-fatal to save
      }
    }

    return NextResponse.json({
      success: true,
      count: insertedRecords?.length || 0,
      records: insertedRecords,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to save records" },
      { status: 500 }
    );
  }
}
