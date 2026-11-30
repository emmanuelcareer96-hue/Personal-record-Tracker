import { Resend } from "resend";

export type EscalationTier = "email" | "telegram" | "sms_whatsapp" | null;

export interface EscalationDeliveryResult {
  channel: "email" | "telegram" | "sms_whatsapp";
  delivered: boolean;
  simulated: boolean;
  providerMessageId?: string;
  errorMessage?: string;
}

/**
 * Determines which remote escalation channel should fire based on minutes past scheduled start.
 * - +45 min ignored -> Email (Resend)
 * - +60 min ignored -> Telegram Bot direct message
 * - +90 min ignored -> SMS / WhatsApp adapter
 */
export function determineEscalationTier(minutesPastStart: number): EscalationTier {
  if (minutesPastStart >= 90) return "sms_whatsapp";
  if (minutesPastStart >= 60) return "telegram";
  if (minutesPastStart >= 45) return "email";
  return null;
}

/**
 * Dispatches +45m critical alert email via Resend (or clean simulation if RESEND_API_KEY is unset).
 */
export async function dispatchEmailEscalation(params: {
  toEmail: string;
  taskTitle: string;
  minutesLate: number;
}): Promise<EscalationDeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey || apiKey === "dummy" || apiKey.startsWith("re_test")) {
    console.log(
      `[Email Escalation Simulation] To: ${params.toEmail} | Subject: "URGENT: ${params.taskTitle} (${params.minutesLate}m overdue)"`
    );
    return {
      channel: "email",
      delivered: true,
      simulated: true,
      providerMessageId: `sim_email_${Date.now()}`,
    };
  }

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "2027 Goals Command <alerts@resend.dev>",
      to: params.toEmail,
      subject: `URGENT ESCALATION: ${params.taskTitle} (+${params.minutesLate}m unstarted)`,
      html: `
        <div style="font-family: sans-serif; padding: 20px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
          <h2 style="color: #f43f5e;">Strong Alarm Ignored (+${params.minutesLate} min)</h2>
          <p>Your scheduled block <strong>${params.taskTitle}</strong> has not been started.</p>
          <p>Open your 2027 Goals Command Center immediately to start, complete, or reschedule.</p>
        </div>
      `,
    });

    if (error) {
      return {
        channel: "email",
        delivered: false,
        simulated: false,
        errorMessage: error.message,
      };
    }

    return {
      channel: "email",
      delivered: true,
      simulated: false,
      providerMessageId: data?.id,
    };
  } catch (err: any) {
    return {
      channel: "email",
      delivered: false,
      simulated: false,
      errorMessage: err.message,
    };
  }
}

/**
 * Dispatches +60m Telegram Bot direct message (or clean simulation if TELEGRAM_BOT_TOKEN is unset).
 */
export async function dispatchTelegramEscalation(params: {
  chatId?: string | null;
  taskTitle: string;
  minutesLate: number;
}): Promise<EscalationDeliveryResult> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const targetChatId = params.chatId || process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !targetChatId) {
    console.log(
      `[Telegram Escalation Simulation] ChatId: ${targetChatId || "unset"} | Msg: "URGENT: ${params.taskTitle} (+${params.minutesLate}m overdue)"`
    );
    return {
      channel: "telegram",
      delivered: true,
      simulated: true,
      providerMessageId: `sim_tg_${Date.now()}`,
    };
  }

  try {
    const text = `🚨 *2027 GOALS ESCALATION (+${params.minutesLate}m)*\n\nTask: *${params.taskTitle}*\nStatus: Unstarted after strong alarm.\n\nTap into your Command Center now to execute.`;

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: targetChatId,
        text,
        parse_mode: "Markdown",
      }),
    });

    const json = await res.json();
    if (!res.ok || !json.ok) {
      return {
        channel: "telegram",
        delivered: false,
        simulated: false,
        errorMessage: json.description || `HTTP ${res.status}`,
      };
    }

    return {
      channel: "telegram",
      delivered: true,
      simulated: false,
      providerMessageId: String(json.result?.message_id || ""),
    };
  } catch (err: any) {
    return {
      channel: "telegram",
      delivered: false,
      simulated: false,
      errorMessage: err.message,
    };
  }
}
