import { createServiceClient } from "@/lib/supabase/service";

export type GoalCarryType = "cumulative_quantity" | "time_slot" | "binary_habit" | "milestone";

export interface UnmetTask {
  id: string;
  plan_id: string;
  user_id: string;
  key_result_id?: string | null;
  title: string;
  task_category: string;
  target_value: number;
  actual_value: number;
  unit: string;
  status: string;
  carry_count: number;
}

export interface CarryoverRecord {
  id: string;
  user_id: string;
  plan_id?: string | null;
  origin_occurrence_id: string;
  target_date: string;
  goal_type: GoalCarryType;
  metric_category: string;
  amount: number;
  consecutive_days: number;
  reason?: string | null;
  is_resolved: boolean;
  resolved_at?: string | null;
}

/**
 * Classifies an occurrence into one of the 4 strict carryover goal types.
 */
export function classifyGoalType(category: string, unit: string): GoalCarryType {
  const cat = category.toLowerCase();
  const u = unit.toLowerCase();

  if (
    cat.includes("prospect") ||
    cat.includes("bible") ||
    cat.includes("reading") ||
    u.includes("prospect") ||
    u.includes("chapter") ||
    u.includes("page")
  ) {
    return "cumulative_quantity";
  }

  if (
    cat.includes("prayer") ||
    cat.includes("training") ||
    cat.includes("planning") ||
    cat.includes("followup") ||
    cat.includes("night") ||
    u.includes("hour") ||
    u.includes("session")
  ) {
    return "time_slot";
  }

  if (
    cat.includes("routine") ||
    cat.includes("exercise") ||
    cat.includes("nutrition") ||
    cat.includes("devotion")
  ) {
    return "binary_habit";
  }

  return "cumulative_quantity";
}

/**
 * Pure helper: Computes next day target for cumulative quantity with shortfall.
 * T_today = base_target + carried_shortfall
 */
export function computeCumulativeNextTarget(baseTarget: number, shortfall: number): {
  baseTarget: number;
  carriedShortfall: number;
  totalTarget: number;
} {
  const safeShortfall = Math.max(0, shortfall);
  return {
    baseTarget,
    carriedShortfall: safeShortfall,
    totalTarget: baseTarget + safeShortfall,
  };
}

/**
 * Pure helper: Checks if carryover consecutive days count has hit snowball risk threshold (>= 5 days).
 */
export function isSnowballRisk(consecutiveDays: number): boolean {
  return consecutiveDays >= 5;
}

/**
 * Processes midnight cutoff for a user's occurrences on a specific date.
 * Carries over unmet tasks according to the 4 strict goal types.
 */
export async function processMidnightCutoffForDate(
  userId: string,
  cutoffDateStr: string,
  nextDateStr: string
) {
  const supabase = createServiceClient() as any;

  // 1. Fetch all occurrences for cutoff date
  const { data: occurrences, error: occError } = await supabase
    .from("occurrences")
    .select("*")
    .eq("user_id", userId)
    .eq("date", cutoffDateStr);

  if (occError || !occurrences || occurrences.length === 0) {
    return { processedCount: 0, carryoversCreated: 0, alertsCreated: 0 };
  }

  let carryoversCreated = 0;
  let alertsCreated = 0;

  for (const occ of occurrences as UnmetTask[]) {
    const actual = Number(occ.actual_value || 0);
    const target = Number(occ.target_value || 0);
    const isUnmet = occ.status !== "done" && actual < target;

    if (!isUnmet) continue;

    const shortfall = target - actual;
    const goalType = classifyGoalType(occ.task_category, occ.unit);

    // 2. Query previous unresolved carryovers for this category to calculate consecutive_days
    const { data: prevCarryovers } = await supabase
      .from("carryovers")
      .select("consecutive_days")
      .eq("user_id", userId)
      .eq("metric_category", occ.task_category)
      .eq("is_resolved", false)
      .order("created_at", { ascending: false })
      .limit(1);

    const prevConsecutive = prevCarryovers && prevCarryovers.length > 0
      ? prevCarryovers[0].consecutive_days
      : 0;

    const consecutiveDays = prevConsecutive + 1;

    // 3. Insert carryover record
    const { error: carryError } = await supabase.from("carryovers").insert({
      user_id: userId,
      plan_id: occ.plan_id,
      origin_occurrence_id: occ.id,
      target_date: nextDateStr,
      goal_type: goalType,
      metric_category: occ.task_category,
      amount: shortfall,
      consecutive_days: consecutiveDays,
      reason: `Unmet task from ${cutoffDateStr}: ${actual} of ${target} completed`,
      is_resolved: false,
    });

    if (!carryError) {
      carryoversCreated++;
    }

    // 4. Update status of the origin occurrence
    if (goalType === "cumulative_quantity") {
      await supabase
        .from("occurrences")
        .update({
          status: "carried",
          carry_count: (occ.carry_count || 0) + 1,
          updated_at: new Date().toISOString(),
        })
        .eq("id", occ.id);

      // Roll shortfall into next day's matching occurrence if already generated
      const { data: nextOcc } = await supabase
        .from("occurrences")
        .select("id, target_value")
        .eq("user_id", userId)
        .eq("date", nextDateStr)
        .eq("task_category", occ.task_category)
        .maybeSingle();

      if (nextOcc) {
        await supabase
          .from("occurrences")
          .update({
            target_value: Number(nextOcc.target_value) + shortfall,
            carried_from_id: occ.id,
            carry_count: (occ.carry_count || 0) + 1,
            updated_at: new Date().toISOString(),
          })
          .eq("id", nextOcc.id);
      }
    } else if (goalType === "time_slot") {
      // Mark original missed; schedule makeup occurrence in buffer
      await supabase
        .from("occurrences")
        .update({
          status: "missed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", occ.id);

      // Insert makeup block on next date
      await supabase.from("occurrences").insert({
        plan_id: occ.plan_id,
        user_id: userId,
        key_result_id: occ.key_result_id,
        date: nextDateStr,
        start_at: `${nextDateStr}T17:00:00.000Z`,
        end_at: `${nextDateStr}T18:00:00.000Z`,
        title: `[Makeup] ${occ.title}`,
        task_category: occ.task_category,
        target_value: shortfall,
        actual_value: 0,
        unit: occ.unit,
        status: "pending",
        carried_from_id: occ.id,
        carry_count: 1,
      });
    } else if (goalType === "binary_habit") {
      // Mark missed and create "Never Miss Twice" protocol alert
      await supabase
        .from("occurrences")
        .update({
          status: "missed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", occ.id);

      await supabase.from("risk_alerts").insert({
        user_id: userId,
        plan_id: occ.plan_id,
        alert_type: "pacing_catchup",
        severity: "warning",
        title: `Never Miss Twice: ${occ.title}`,
        message: `You missed your daily routine for ${occ.title} on ${cutoffDateStr}. In our strict system, missing twice is a broken identity. Prioritize this today!`,
        metadata: { origin_id: occ.id, date: cutoffDateStr },
      });
      alertsCreated++;
    }

    // 5. Check 5-day Snowballing Risk
    if (isSnowballRisk(consecutiveDays)) {
      await supabase.from("risk_alerts").insert({
        user_id: userId,
        plan_id: occ.plan_id,
        alert_type: "snowball_backlog",
        severity: "critical",
        title: `5-Day Snowball Backlog: ${occ.title}`,
        message: `Critical Warning: Unmet load for ${occ.title} has carried over for ${consecutiveDays} consecutive days without being resolved. Stop accumulation now.`,
        metadata: {
          category: occ.task_category,
          consecutive_days: consecutiveDays,
          shortfall,
        },
      });
      alertsCreated++;
    }
  }

  return { processedCount: occurrences.length, carryoversCreated, alertsCreated };
}

/**
 * Returns active unresolved carryovers and alerts for a user on a given date.
 */
export async function getActiveCarryoversAndAlerts(userId: string, dateStr: string) {
  const supabase = createServiceClient() as any;

  const { data: carryovers } = await supabase
    .from("carryovers")
    .select("*")
    .eq("user_id", userId)
    .eq("target_date", dateStr)
    .eq("is_resolved", false);

  const { data: alerts } = await supabase
    .from("risk_alerts")
    .select("*")
    .eq("user_id", userId)
    .eq("is_dismissed", false)
    .order("created_at", { ascending: false });

  return {
    carryovers: carryovers || [],
    alerts: alerts || [],
  };
}
