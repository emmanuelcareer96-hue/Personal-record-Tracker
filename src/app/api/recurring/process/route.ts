import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { processDueRecurringRules } from "@/lib/recurring/engine";
import { verifyCronAuthorization } from "@/lib/security/cron-auth";

/**
 * POST /api/recurring/process
 * Immediately processes any due recurring rules for the authenticated user
 */
export async function POST(req: NextRequest) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Allow either authenticated user or valid constant-time cron secret
  const isCron = verifyCronAuthorization(req);

  if (!user && !isCron) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const targetUserId = user ? user.id : undefined;

  try {
    const result = await processDueRecurringRules(targetUserId);
    return NextResponse.json({
      success: true,
      processed: result.processed,
      createdCount: result.createdRecords.length,
      createdRecords: result.createdRecords,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[Process Recurring Error]:", err);
    return NextResponse.json(
      { error: err.message || "Failed to process recurring rules" },
      { status: 500 }
    );
  }
}
