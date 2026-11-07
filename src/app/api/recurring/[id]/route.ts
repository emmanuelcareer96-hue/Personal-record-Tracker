import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { UpdateRecurringRuleSchema } from "@/lib/validations/recurring";

/**
 * PATCH /api/recurring/[id]
 * Updates a recurring rule (frequency, is_active, template, etc.)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = UpdateRecurringRuleSchema.parse(body);

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (validated.frequency !== undefined) updatePayload.frequency = validated.frequency;
    if (validated.is_active !== undefined) updatePayload.is_active = validated.is_active;
    if (validated.next_due_at !== undefined) updatePayload.next_due_at = validated.next_due_at;
    if (validated.record_template !== undefined) updatePayload.record_template = validated.record_template;

    const { data: updated, error } = await (supabase as any)
      .from("recurring_rules")
      .update(updatePayload)
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(updated);
  } catch (err: any) {
    if (err.name === "ZodError") {
      return NextResponse.json({ error: err.errors[0]?.message || "Validation failed" }, { status: 400 });
    }
    return NextResponse.json({ error: err.message || "Failed to update rule" }, { status: 500 });
  }
}

/**
 * DELETE /api/recurring/[id]
 * Permanently removes a recurring rule
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await (supabase as any)
    .from("recurring_rules")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
