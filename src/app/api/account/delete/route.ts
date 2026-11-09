import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

export async function DELETE() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const serviceClient = createServiceClient();
    const userId = user.id;

    // Purge user records across all tables
    await serviceClient.from("records").delete().eq("user_id", userId);
    await serviceClient.from("summaries").delete().eq("user_id", userId);
    await serviceClient.from("goals").delete().eq("user_id", userId);
    await serviceClient.from("recurring_rules").delete().eq("user_id", userId);
    await serviceClient.from("categories").delete().eq("user_id", userId);
    await serviceClient.from("profiles").delete().eq("id", userId);

    // Delete user from Supabase auth
    const { error: deleteAuthError } = await serviceClient.auth.admin.deleteUser(userId);
    if (deleteAuthError) {
      console.error("Failed to delete user from auth:", deleteAuthError.message);
    }

    // Sign out session
    await supabase.auth.signOut();

    return NextResponse.json({
      success: true,
      message: "Your account and all associated personal records have been permanently deleted.",
    });
  } catch (err: any) {
    console.error("Account deletion failed:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to delete account. Please try again." },
      { status: 500 }
    );
  }
}
