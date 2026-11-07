import { createServiceClient } from "@/lib/supabase/service";
import { generateDigestHtml } from "./templates/digest";
import { sendEmail } from "./resend";
import { computeAndStoreRollup } from "@/lib/rollups/engine";
import { getWeekBounds, getMonthBounds } from "@/lib/rollups/periods";
import { DayMetrics } from "@/types/records";
import { subDays, subMonths, format } from "date-fns";

export interface DigestDispatchResult {
  userId: string;
  email: string;
  status: "sent" | "failed" | "skipped";
  id?: string;
  reason?: string;
}

/**
 * Sends a weekly or monthly digest to a specific user
 */
export async function sendUserDigest(
  userId: string,
  periodType: "week" | "month",
  targetDate?: string // Defaults to yesterday/last period
): Promise<{ success: boolean; error?: string; id?: string }> {
  const supabase = createServiceClient();

  // 1. Fetch user profile
  const { data: profile, error: profileErr } = await (supabase as any)
    .from("profiles")
    .select("id, timezone, week_start_day, currency")
    .eq("id", userId)
    .single();

  if (profileErr || !profile) {
    return { success: false, error: "User profile not found" };
  }

  // 2. Fetch user email from auth.admin
  const { data: authUserData, error: authUserErr } = await supabase.auth.admin.getUserById(userId);
  if (authUserErr || !authUserData?.user?.email) {
    return { success: false, error: "User auth email not found" };
  }
  const email = authUserData.user.email;

  // 3. Determine the target date for the digest
  // Default to the previous week or previous month
  const tz = profile.timezone || "UTC";
  const now = new Date();
  const dateObj = targetDate
    ? new Date(targetDate)
    : periodType === "week"
    ? subDays(now, 7)
    : subMonths(now, 1);

  const formattedDate = format(dateObj, "yyyy-MM-dd");
  const bounds =
    periodType === "week"
      ? getWeekBounds(formattedDate, profile.week_start_day || 1, tz)
      : getMonthBounds(formattedDate, tz);

  // 4. Look up existing summary or compute it
  let { data: summary } = await (supabase as any)
    .from("summaries")
    .select("*")
    .eq("user_id", userId)
    .eq("period_type", periodType)
    .eq("period_start", bounds.periodStart)
    .single();

  if (!summary) {
    summary = await computeAndStoreRollup(
      userId,
      periodType,
      bounds.periodStart,
      bounds.periodEnd,
      bounds.startUtc,
      bounds.endUtc
    );
  }

  const metrics = (summary.metrics as DayMetrics) || {
    tasks: { total: 0, completed: 0, doing: 0, todo: 0, completion_rate: 0, by_priority: { high: 0, medium: 0, low: 0 } },
    habits: { total_logged: 0, completed_count: 0 },
    time: { total_minutes: 0, total_hours: 0, by_category: {} },
    money: { income: 0, expense: 0, net: 0, by_category: {} },
    journal: { count: 0, average_mood: null },
  };

  // 5. Generate HTML
  const subject =
    periodType === "week"
      ? `Your Weekly Digest (${bounds.periodStart} to ${bounds.periodEnd})`
      : `Your Monthly Digest (${bounds.periodStart} to ${bounds.periodEnd})`;

  const html = generateDigestHtml({
    periodType,
    periodStart: bounds.periodStart,
    periodEnd: bounds.periodEnd,
    metrics,
    currency: profile.currency || "USD",
    userEmail: email,
  });

  // 6. Dispatch email
  const sendRes = await sendEmail({
    to: email,
    subject,
    html,
  });

  return sendRes;
}

/**
 * Dispatches scheduled digests to all users who have opted in
 */
export async function dispatchScheduledDigests(
  periodType: "week" | "month"
): Promise<{
  processed: number;
  sent: number;
  failed: number;
  results: DigestDispatchResult[];
}> {
  const supabase = createServiceClient();
  const flagColumn = periodType === "week" ? "email_digest_weekly" : "email_digest_monthly";

  // Fetch all opted-in profiles
  const { data: profiles, error: pErr } = await (supabase as any)
    .from("profiles")
    .select("id, timezone, week_start_day, currency")
    .eq(flagColumn, true);

  if (pErr || !profiles) {
    console.error("[Digest Error] Failed to fetch opted-in profiles:", pErr);
    return { processed: 0, sent: 0, failed: 0, results: [] };
  }

  const results: DigestDispatchResult[] = [];
  let sentCount = 0;
  let failedCount = 0;

  for (const prof of profiles) {
    try {
      const res = await sendUserDigest(prof.id, periodType);
      if (res.success) {
        sentCount++;
        results.push({
          userId: prof.id,
          email: "(sent)",
          status: "sent",
          id: res.id,
        });
      } else {
        failedCount++;
        results.push({
          userId: prof.id,
          email: "(failed)",
          status: "failed",
          reason: res.error,
        });
      }
    } catch (err: any) {
      failedCount++;
      results.push({
        userId: prof.id,
        email: "(error)",
        status: "failed",
        reason: err.message,
      });
    }
  }

  return {
    processed: profiles.length,
    sent: sentCount,
    failed: failedCount,
    results,
  };
}
