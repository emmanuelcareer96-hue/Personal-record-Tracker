import { NextRequest, NextResponse } from "next/server";
import { verifyCronAuthorization } from "@/lib/security/cron-auth";
import { createServiceClient } from "@/lib/supabase/service";
import {
  determineEscalationTier,
  dispatchEmailEscalation,
  dispatchTelegramEscalation,
} from "@/lib/goals/notifications/escalation";

export async function GET(request: NextRequest) {
  if (!verifyCronAuthorization(request)) {
    return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
  }

  const supabase = createServiceClient() as any;
  const now = new Date();
  const threshold45m = new Date(now.getTime() - 45 * 60 * 1000).toISOString();
  const threshold6h = new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString();

  try {
    // Query pending occurrences between 45m and 6h past start_at
    const { data: overdueOccurrences, error } = await supabase
      .from("occurrences")
      .select("id, user_id, title, start_at")
      .eq("status", "pending")
      .lte("start_at", threshold45m)
      .gte("start_at", threshold6h);

    if (error) throw new Error(error.message);

    let escalationsSent = 0;

    for (const occ of overdueOccurrences || []) {
      const minutesLate = Math.floor(
        (now.getTime() - new Date(occ.start_at).getTime()) / 60000
      );
      const tier = determineEscalationTier(minutesLate);
      if (!tier) continue;

      const { data: prefs } = await supabase
        .from("notification_preferences")
        .select("escalation_enabled, escalation_email, telegram_chat_id")
        .eq("user_id", occ.user_id)
        .maybeSingle();

      if (prefs && prefs.escalation_enabled === false) continue;

      const { data: profile } = await supabase
        .from("profiles")
        .select("email")
        .eq("id", occ.user_id)
        .maybeSingle();

      const targetEmail = prefs?.escalation_email || profile?.email;

      if (tier === "email" && targetEmail) {
        const res = await dispatchEmailEscalation({
          toEmail: targetEmail,
          taskTitle: occ.title,
          minutesLate,
        });
        await supabase.from("notification_log").insert({
          user_id: occ.user_id,
          channel: "email",
          provider_message_id: res.providerMessageId || null,
          status: res.delivered ? "delivered" : "failed",
          error_message: res.errorMessage || null,
        });
        if (res.delivered) escalationsSent++;
      } else if (tier === "telegram" || tier === "sms_whatsapp") {
        const res = await dispatchTelegramEscalation({
          chatId: prefs?.telegram_chat_id,
          taskTitle: occ.title,
          minutesLate,
        });
        await supabase.from("notification_log").insert({
          user_id: occ.user_id,
          channel: "telegram",
          provider_message_id: res.providerMessageId || null,
          status: res.delivered ? "delivered" : "failed",
          error_message: res.errorMessage || null,
        });
        if (res.delivered) escalationsSent++;
      }
    }

    return NextResponse.json({
      success: true,
      checkedCount: (overdueOccurrences || []).length,
      escalationsSent,
      timestamp: now.toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
