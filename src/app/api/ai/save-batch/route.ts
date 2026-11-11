import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { createNewRecord, getUserProfile } from "@/lib/services/records";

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
    const profile = await getUserProfile(user.id);
    const timezone = profile.timezone || "UTC";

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

    const createdRecords = [];

    for (const item of items) {
      let categoryId: string | null = null;
      const catName = item.category_name?.trim();

      if (catName) {
        const key = `${item.type}:${catName.toLowerCase()}`;
        if (categoryMap.has(key)) {
          categoryId = categoryMap.get(key)!;
        } else {
          try {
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
              .maybeSingle();

            if (newCat?.id) {
              categoryId = newCat.id;
              categoryMap.set(key, newCat.id);
            }
          } catch {
            // Category creation failed non-fatally; proceed without category
          }
        }
      }

      const rec = await createNewRecord(
        user.id,
        {
          type: item.type,
          title: item.title,
          occurred_at: item.occurred_at,
          numeric_value: item.numeric_value ?? null,
          unit: item.unit ?? null,
          status: item.type === "task" ? "done" : null,
          category_id: categoryId,
          payload: {},
        },
        timezone
      );

      createdRecords.push(rec);
    }

    return NextResponse.json({
      success: true,
      count: createdRecords.length,
      records: createdRecords,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to save records" },
      { status: 500 }
    );
  }
}
