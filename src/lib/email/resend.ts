import { Resend } from "resend";

let resendClient: Resend | null = null;

export function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.startsWith("re_1234567890")) {
    return null;
  }
  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
}

export interface SendEmailResult {
  success: boolean;
  id?: string;
  simulated?: boolean;
  error?: string;
}

/**
 * Sends an email using Resend, or simulates sending if RESEND_API_KEY is not configured
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
  from,
}: SendEmailOptions): Promise<SendEmailResult> {
  const defaultFrom =
    process.env.RESEND_FROM_EMAIL || "Personal Records Tracker <onboarding@resend.dev>";
  const fromAddress = from || defaultFrom;

  const resend = getResendClient();

  if (!resend) {
    // Development / test simulation
    console.info(`[Email Simulation] To: ${to} | Subject: "${subject}"`);
    return {
      success: true,
      id: `simulated-${Date.now()}`,
      simulated: true,
    };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
    });

    if (error) {
      console.error("[Resend Error]:", error);
      return { success: false, error: error.message };
    }

    return { success: true, id: data?.id };
  } catch (err: any) {
    console.error("[Email Exception]:", err);
    return { success: false, error: err.message || "Failed to send email" };
  }
}
