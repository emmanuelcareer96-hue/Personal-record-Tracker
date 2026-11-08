import crypto from "crypto";
import { createServiceClient } from "@/lib/supabase/service";

export async function dispatchWebhooks(
  userId: string,
  event: string,
  data: Record<string, any>
): Promise<void> {
  try {
    const supabase = createServiceClient();

    const { data: webhooks, error } = await (supabase
      .from("webhooks") as any)
      .select("id, url, secret, events")
      .eq("user_id", userId)
      .eq("is_active", true);

    if (error || !webhooks || (webhooks as any[]).length === 0) return;

    const payload = JSON.stringify({
      event,
      timestamp: new Date().toISOString(),
      data,
    });

    const promises = (webhooks as any[])
      .filter((w) => Array.isArray(w.events) && (w.events.includes(event) || w.events.includes("*")))
      .map(async (w) => {
        try {
          const timestamp = Math.floor(Date.now() / 1000).toString();
          const signature = crypto
            .createHmac("sha256", w.secret)
            .update(`${timestamp}.${payload}`)
            .digest("hex");

          await fetch(w.url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "User-Agent": "Personal-Records-Tracker-Webhooks/1.0",
              "x-webhook-event": event,
              "x-webhook-timestamp": timestamp,
              "x-webhook-signature": signature,
            },
            body: payload,
            signal: AbortSignal.timeout(5000), // 5s timeout
          });
        } catch {
          // Failure to deliver to external webhook should not break primary flow
        }
      });

    await Promise.allSettled(promises);
  } catch {
    // Non-fatal
  }
}
