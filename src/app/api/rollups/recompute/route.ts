import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { recomputeAllRollupsForDate } from "@/lib/rollups/engine";
import { getUserProfile } from "@/lib/services/records";
import { getTodayDateInTimezone } from "@/lib/utils/dates";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await getUserProfile(user.id);
  const timezone = profile.timezone || "UTC";

  try {
    const body = await request.json().catch(() => ({}));
    const targetDate = body.date || getTodayDateInTimezone(timezone);

    const summaries = await recomputeAllRollupsForDate(user.id, targetDate);
    return NextResponse.json({
      success: true,
      targetDate,
      summaries,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
