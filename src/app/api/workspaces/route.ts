import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const CreateWorkspaceSchema = z.object({
  name: z.string().min(2, "Workspace name must be at least 2 characters").max(50),
  is_family: z.boolean().optional().default(false),
});

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Workspaces user owns or is a member of
    const { data: workspaces, error } = await (supabase
      .from("workspaces") as any)
      .select(`
        id,
        name,
        owner_id,
        is_family,
        created_at,
        workspace_members(role, user_id)
      `)
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ workspaces: workspaces || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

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
    const parsed = CreateWorkspaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // 1. Insert Workspace
    const { data: workspace, error: wsError } = await (supabase
      .from("workspaces") as any)
      .insert({
        name: parsed.data.name.trim(),
        owner_id: user.id,
        is_family: parsed.data.is_family,
      })
      .select()
      .single();

    if (wsError || !workspace) {
      return NextResponse.json({ error: wsError?.message || "Failed to create workspace" }, { status: 500 });
    }

    // 2. Add owner to workspace_members
    await (supabase.from("workspace_members") as any).insert({
      workspace_id: (workspace as any).id,
      user_id: user.id,
      role: "owner",
    });

    return NextResponse.json({ success: true, workspace });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
