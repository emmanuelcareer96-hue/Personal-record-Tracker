import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { sendUserDigest } from "@/lib/email/service";

/**
 * POST /api/profile/test-digest
 * Dispatches a test digest email to the currently logged in user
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
    const body = await req.json().catch(() => ({}));
    const periodType = body.periodType === "month" ? "month" : "week";

    const result = await sendUserDigest(user.id, periodType);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to send digest email" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Test ${periodType}ly digest sent successfully! Check your inbox or simulator log.`,
      id: result.id,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}
