import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { CreateRecurringRuleSchema } from "@/lib/validations/recurring";

/**
 * GET /api/recurring
 * Returns all recurring rules for the authenticated user
 */
export async function GET() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: rules, error } = await (supabase as any)
    .from("recurring_rules")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(rules || []);
}

/**
 * POST /api/recurring
 * Creates a new recurring rule for the authenticated user
 */
export async function POST(req: NextRequest) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = CreateRecurringRuleSchema.parse(body);

    const nextDueAt = validated.next_due_at || new Date().toISOString();

    const { data: rule, error } = await (supabase as any)
      .from("recurring_rules")
      .insert({
        user_id: user.id,
        frequency: validated.frequency,
        record_template: validated.record_template,
        next_due_at: nextDueAt,
        is_active: validated.is_active ?? true,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(rule, { status: 201 });
  } catch (err: any) {
    if (err.name === "ZodError") {
      return NextResponse.json({ error: err.errors[0]?.message || "Validation failed" }, { status: 400 });
    }
    return NextResponse.json({ error: err.message || "Failed to create rule" }, { status: 500 });
  }
}
