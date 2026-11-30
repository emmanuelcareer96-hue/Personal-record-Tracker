import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { checkUserEntitlement } from "@/lib/goals/entitlements";
import {
  dispatchEmailEscalation,
  dispatchTelegramEscalation,
} from "@/lib/goals/notifications/escalation";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlement = await checkUserEntitlement(user.id);
  if (!entitlement.entitled) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const serviceClient = createServiceClient() as any;
  const { data: prefs } = await serviceClient
    .from("notification_preferences")
    .select("escalation_enabled, escalation_email, telegram_chat_id, whatsapp_phone")
    .eq("user_id", user.id)
    .maybeSingle();

  return NextResponse.json({
    escalation: prefs || {
      escalation_enabled: true,
      escalation_email: user.email || "",
      telegram_chat_id: "",
      whatsapp_phone: "",
    },
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlement = await checkUserEntitlement(user.id);
  if (!entitlement.entitled) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { action, escalation_enabled, escalation_email, telegram_chat_id, whatsapp_phone } = body;

    const serviceClient = createServiceClient() as any;

    if (action === "save_settings") {
      const { error } = await serviceClient.from("notification_preferences").upsert({
        user_id: user.id,
        escalation_enabled: escalation_enabled ?? true,
        escalation_email: escalation_email || null,
        telegram_chat_id: telegram_chat_id || null,
        whatsapp_phone: whatsapp_phone || null,
        updated_at: new Date().toISOString(),
      });

      if (error) throw new Error(error.message);
      return NextResponse.json({ success: true });
    }

    if (action === "test_email") {
      const res = await dispatchEmailEscalation({
        toEmail: escalation_email || user.email || "owner@example.com",
        taskTitle: "Morning Prospecting Basic (Diagnostics Test)",
        minutesLate: 45,
      });
      return NextResponse.json({ success: res.delivered, result: res });
    }

    if (action === "test_telegram") {
      const res = await dispatchTelegramEscalation({
        chatId: telegram_chat_id,
        taskTitle: "Morning Prospecting Basic (Diagnostics Test)",
        minutesLate: 60,
      });
      return NextResponse.json({ success: res.delivered, result: res });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
