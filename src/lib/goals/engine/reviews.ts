import { createServiceClient } from "@/lib/supabase/service";

export type ReviewType =
  | "daily"
  | "weekly"
  | "monthly"
  | "q1_3m"
  | "q2_6m"
  | "q3_9m"
  | "q4_12m"
  | "annual";

export interface AreaScores {
  business: number;
  financial: number;
  health: number;
  spiritual: number;
  material: number;
}

export interface MetricsSnapshot {
  periodStart: string;
  periodEnd: string;
  tasksCompleted: number;
  tasksTotal: number;
  prospectsContacted: number;
  teamsBuilt: number;
  incomeEarnedUsd: number;
  savingsUsd: number;
  bibleChaptersRead: number;
  prayerHours: number;
}

export const DEFAULT_ACCOUNTABILITY_RECIPIENTS = [
  {
    name: "Mrs Adeleke",
    role: "sponsor" as const,
    cadence: "weekly_friday" as const,
  },
  {
    name: "Miss Halimah",
    role: "upline" as const,
    cadence: "weekly_friday" as const,
  },
  {
    name: "Mr Timileyin Samuel Fakulujo",
    role: "upline_director" as const,
    cadence: "monthly_last_day" as const,
  },
];

export const QUARTERLY_AND_ANNUAL_DATES_2027: Array<{
  type: ReviewType;
  label: string;
  periodStart: string;
  periodEnd: string;
}> = [
  { type: "q1_3m", label: "3-Month / Q1 Review", periodStart: "2027-01-01", periodEnd: "2027-03-31" },
  { type: "q2_6m", label: "6-Month / Q2 Review", periodStart: "2027-04-01", periodEnd: "2027-06-30" },
  { type: "q3_9m", label: "9-Month / Q3 Review", periodStart: "2027-07-01", periodEnd: "2027-09-30" },
  { type: "q4_12m", label: "12-Month / Q4 Review", periodStart: "2027-10-01", periodEnd: "2027-12-31" },
  { type: "annual", label: "2027 Full Annual Review", periodStart: "2027-01-01", periodEnd: "2027-12-31" },
];

/**
 * Computes overall score out of 10 from the 5 goal areas.
 */
export function calculateAverageAreaScore(scores: AreaScores): number {
  const vals = [
    scores.business,
    scores.financial,
    scores.health,
    scores.spiritual,
    scores.material,
  ].map((v) => Math.min(10, Math.max(0, Number(v) || 0)));

  const sum = vals.reduce((a, b) => a + b, 0);
  return Math.round((sum / 5) * 10) / 10;
}

/**
 * Verifies if an accountability report share token is currently valid and owner-approved.
 */
export function isShareTokenValid(
  tokenExpiresAtIso: string,
  approvedByOwnerAtIso: string | null,
  nowMs: number = Date.now()
): boolean {
  if (!approvedByOwnerAtIso) return false;
  const expMs = new Date(tokenExpiresAtIso).getTime();
  return !isNaN(expMs) && expMs > nowMs;
}

/**
 * Compiles live metrics from occurrences and domain tables for a review period.
 */
export async function compileMetricsSnapshot(
  userId: string,
  periodStart: string,
  periodEnd: string
): Promise<MetricsSnapshot> {
  const supabase = createServiceClient() as any;

  // 1. Occurrences in period
  const { data: occs } = await supabase
    .from("occurrences")
    .select("status, task_category, actual_value")
    .eq("user_id", userId)
    .gte("date", periodStart)
    .lte("date", periodEnd);

  const occList = occs || [];
  const tasksTotal = occList.length;
  const tasksCompleted = occList.filter((o: any) => o.status === "done").length;

  const prospectsFromOccs = occList
    .filter((o: any) => o.task_category === "business_prospecting")
    .reduce((sum: number, o: any) => sum + Number(o.actual_value || 0), 0);

  const prayerHours = occList
    .filter((o: any) => o.task_category === "spiritual_prayer")
    .reduce((sum: number, o: any) => sum + Number(o.actual_value || 0), 0);

  // 2. Income entries in period
  const { data: incomeRows } = await supabase
    .from("income_entries")
    .select("amount_usd, savings_allocated_usd")
    .eq("user_id", userId)
    .gte("entry_date", periodStart)
    .lte("entry_date", periodEnd);

  const incomeEarnedUsd = (incomeRows || []).reduce(
    (s: number, r: any) => s + Number(r.amount_usd || 0),
    0
  );
  const savingsUsd = (incomeRows || []).reduce(
    (s: number, r: any) => s + Number(r.savings_allocated_usd || 0),
    0
  );

  // 3. Teams built
  const { data: teamRows } = await supabase
    .from("team_members")
    .select("id")
    .eq("user_id", userId);

  const teamsBuilt = (teamRows || []).length;

  // 4. Bible chapters read total
  const { data: bibleRows } = await supabase
    .from("bible_progress")
    .select("chapters_read")
    .eq("user_id", userId);

  const bibleChaptersRead = (bibleRows || []).reduce(
    (s: number, r: any) => s + Number(r.chapters_read || 0),
    0
  );

  return {
    periodStart,
    periodEnd,
    tasksCompleted,
    tasksTotal,
    prospectsContacted: prospectsFromOccs,
    teamsBuilt,
    incomeEarnedUsd,
    savingsUsd,
    bibleChaptersRead,
    prayerHours: Math.round(prayerHours * 10) / 10,
  };
}
