import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { z } from "zod";
import crypto from "crypto";

const InviteMemberSchema = z.object({
  email: z.string().email("Invalid email address"),
  role: z.enum(["admin", "member", "viewer"]).default("member"),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: workspaceId } = await params;
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify user belongs to this workspace
    const { data: membership } = await (supabase
      .from("workspace_members") as any)
      .select("role")
      .eq("workspace_id", workspaceId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!membership) {
      return NextResponse.json({ error: "Forbidden: Not a member of this workspace" }, { status: 403 });
    }

    // Fetch members with profile emails
    const serviceClient = createServiceClient();
    const { data: members, error: memError } = await (serviceClient
      .from("workspace_members") as any)
      .select(`
        id,
        user_id,
        role,
        created_at,
        profiles(email)
      `)
      .eq("workspace_id", workspaceId);

    if (memError) {
      return NextResponse.json({ error: memError.message }, { status: 500 });
    }

    // Fetch pending invites
    const { data: invites } = await (supabase
      .from("workspace_invites") as any)
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("status", "pending");

    return NextResponse.json({
      members: (members || []).map((m: any) => ({
        id: m.id,
        user_id: m.user_id,
        role: m.role,
        email: m.profiles?.email || "Unknown",
        created_at: m.created_at,
      })),
      invites: invites || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: workspaceId } = await params;
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify user is owner or admin
    const { data: membership } = await (supabase
      .from("workspace_members") as any)
      .select("role")
      .eq("workspace_id", workspaceId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return NextResponse.json({ error: "Forbidden: Only owners and admins can invite members" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = InviteMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const serviceClient = createServiceClient();
    const emailToInvite = parsed.data.email.toLowerCase().trim();

    // Check if target user already exists
    const { data: targetProfile } = await (serviceClient
      .from("profiles") as any)
      .select("id")
      .eq("email", emailToInvite)
      .maybeSingle();

    if (targetProfile) {
      // Check if already in workspace
      const { data: existingMember } = await (supabase
        .from("workspace_members") as any)
        .select("id")
        .eq("workspace_id", workspaceId)
        .eq("user_id", targetProfile.id)
        .maybeSingle();

      if (existingMember) {
        return NextResponse.json({ error: "User is already a member of this workspace" }, { status: 400 });
      }

      // Add user directly
      await (serviceClient.from("workspace_members") as any).insert({
        workspace_id: workspaceId,
        user_id: targetProfile.id,
        role: parsed.data.role,
      });

      return NextResponse.json({
        success: true,
        message: `${emailToInvite} added to workspace`,
      });
    }

    // If user does not exist yet, generate invite token
    const token = crypto.randomBytes(24).toString("hex");
    const { data: invite, error: inviteErr } = await (supabase
      .from("workspace_invites") as any)
      .insert({
        workspace_id: workspaceId,
        email: emailToInvite,
        role: parsed.data.role,
        token,
        status: "pending",
        invited_by: user.id,
      })
      .select()
      .single();

    if (inviteErr) {
      return NextResponse.json({ error: inviteErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `Invitation created for ${emailToInvite}`,
      invite,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: workspaceId } = await params;
    const memberId = req.nextUrl.searchParams.get("memberId");
    if (!memberId) {
      return NextResponse.json({ error: "memberId query param required" }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const serviceClient = createServiceClient();
    const { error } = await (serviceClient
      .from("workspace_members") as any)
      .delete()
      .eq("id", memberId)
      .eq("workspace_id", workspaceId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
