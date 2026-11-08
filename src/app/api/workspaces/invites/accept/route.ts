import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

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
    const { token } = body;
    if (!token) {
      return NextResponse.json({ error: "Invite token required" }, { status: 400 });
    }

    const serviceClient = createServiceClient();
    const { data: invite, error: inviteErr } = await (serviceClient
      .from("workspace_invites") as any)
      .select("id, workspace_id, role, status, expires_at")
      .eq("token", token)
      .single();

    if (inviteErr || !invite) {
      return NextResponse.json({ error: "Invalid or expired invitation" }, { status: 404 });
    }

    if (invite.status !== "pending") {
      return NextResponse.json({ error: `Invitation is already ${invite.status}` }, { status: 400 });
    }

    if (new Date(invite.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "Invitation has expired" }, { status: 400 });
    }

    // Add user as member
    await (serviceClient.from("workspace_members") as any).upsert({
      workspace_id: invite.workspace_id,
      user_id: user.id,
      role: invite.role,
    });

    // Mark invite accepted
    await (serviceClient
      .from("workspace_invites") as any)
      .update({ status: "accepted" })
      .eq("id", invite.id);

    return NextResponse.json({
      success: true,
      message: "Joined workspace successfully",
      workspaceId: invite.workspace_id,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
