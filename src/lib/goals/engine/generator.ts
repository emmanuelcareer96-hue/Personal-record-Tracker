import { createServiceClient } from "@/lib/supabase/service";
import { EMMANUEL_2027_TEMPLATE, PlanTemplateDefinition } from "../templates/emmanuel-2027";

export interface InstantiatePlanResult {
  planId: string;
  isNew: boolean;
  areasCreated: number;
  objectivesCreated: number;
  keyResultsCreated: number;
  milestonesCreated: number;
  rulesCreated: number;
}

/**
 * Instantiates or idempotently updates a Goal Plan from a PlanTemplateDefinition for a user.
 */
export async function instantiateGoalPlan(
  userId: string,
  template: PlanTemplateDefinition = EMMANUEL_2027_TEMPLATE
): Promise<InstantiatePlanResult> {
  const supabase = createServiceClient() as any;

  // 1. Check if user already has an active plan for this year
  const { data } = await supabase
    .from("goal_plans")
    .select("id")
    .eq("user_id", userId)
    .eq("start_date", template.startDate)
    .maybeSingle();

  const existingPlan = data as unknown as { id: string } | null;

  let planId: string;
  let isNew = false;

  if (existingPlan) {
    planId = existingPlan.id;
  } else {
    isNew = true;
    const { data: newPlan, error: planError } = await supabase
      .from("goal_plans")
      .insert({
        user_id: userId,
        title: template.title,
        vision_statement: template.vision,
        start_date: template.startDate,
        end_date: template.endDate,
        status: "active",
        timezone: "Africa/Lagos",
        commitment_signature: template.ownerInfo.name,
        commitment_signed_at: new Date().toISOString(),
        config: {
          sponsor: template.ownerInfo.sponsor,
          upline: template.ownerInfo.upline,
          uplineDirector: template.ownerInfo.uplineDirector,
          finalRank: template.ownerInfo.finalRank,
          launchWeekend: template.launchWeekend,
          eventPlan: template.eventPlan,
          materialGoals: template.materialGoals,
        },
      })
      .select("id")
      .single();

    if (planError || !newPlan) {
      throw new Error(`Failed to create goal plan: ${planError?.message}`);
    }
    planId = newPlan.id;
  }

  let areasCreated = 0;
  let objectivesCreated = 0;
  let keyResultsCreated = 0;
  let milestonesCreated = 0;
  let rulesCreated = 0;

  // 2. Iterate Areas
  for (let aIdx = 0; aIdx < template.areas.length; aIdx++) {
    const areaDef = template.areas[aIdx];

    const { data: area, error: areaError } = await supabase
      .from("goal_areas")
      .upsert(
        {
          plan_id: planId,
          user_id: userId,
          key: areaDef.key,
          name: areaDef.name,
          color: areaDef.color,
          sort_order: aIdx,
        },
        { onConflict: "plan_id,key" }
      )
      .select("id")
      .single();

    if (areaError || !area) {
      throw new Error(`Failed to upsert goal area (${areaDef.key}): ${areaError?.message}`);
    }
    areasCreated++;

    // 3. Iterate Objectives under Area
    for (let oIdx = 0; oIdx < areaDef.objectives.length; oIdx++) {
      const objDef = areaDef.objectives[oIdx];

      // Check if objective already exists by title
      const { data: existingObj } = await supabase
        .from("objectives")
        .select("id")
        .eq("plan_id", planId)
        .eq("area_id", area.id)
        .eq("title", objDef.title)
        .maybeSingle();

      let objectiveId: string;
      if (existingObj) {
        objectiveId = existingObj.id;
      } else {
        const { data: newObj, error: objError } = await supabase
          .from("objectives")
          .insert({
            plan_id: planId,
            area_id: area.id,
            user_id: userId,
            title: objDef.title,
            description: objDef.description || null,
            quarter: objDef.quarter || null,
            sort_order: oIdx,
          })
          .select("id")
          .single();

        if (objError || !newObj) {
          throw new Error(`Failed to create objective: ${objError?.message}`);
        }
        objectiveId = newObj.id;
        objectivesCreated++;
      }

      // 4. Iterate Key Results under Objective
      for (const krDef of objDef.keyResults) {
        const { error: krError } = await supabase
          .from("key_results")
          .upsert(
            {
              plan_id: planId,
              objective_id: objectiveId,
              user_id: userId,
              slug: krDef.slug,
              title: krDef.title,
              metric_type: krDef.metricType,
              unit: krDef.unit,
              target_total: krDef.targetTotal,
              stated_monthly_values: krDef.statedMonthlyValues,
              stated_weekly_values: krDef.statedWeeklyValues,
              stated_daily_values: krDef.statedDailyValues,
              computed_daily_values: krDef.statedDailyValues,
              is_cumulative: krDef.isCumulative,
              aggregation: "sum",
            },
            { onConflict: "plan_id,slug" }
          );

        if (krError) {
          throw new Error(`Failed to upsert key result (${krDef.slug}): ${krError.message}`);
        }
        keyResultsCreated++;
      }
    }
  }

  // 5. Iterate Milestones (Rank targets & Achievements)
  for (const mDef of template.milestones) {
    const { error: mError } = await supabase
      .from("milestones")
      .upsert(
        {
          plan_id: planId,
          user_id: userId,
          area_id: (await supabase.from("goal_areas").select("id").eq("plan_id", planId).eq("key", "business").single()).data!.id,
          title: `${mDef.rankName} (${mDef.rankCode})`,
          deadline_date: mDef.targetDate,
          rank_code: mDef.rankCode,
          main_achievement: mDef.mainAchievement,
          next_action: mDef.nextAction,
          status: "pending",
        },
        { onConflict: "id" }
      );

    if (mError) {
      console.warn(`Milestone notice (${mDef.rankCode}):`, mError.message);
    }
    milestonesCreated++;
  }

  // 6. Iterate Timetable Recurring Rules
  for (const rDef of template.timetableRules) {
    // Check if rule already exists by title
    const { data: existingRule } = await supabase
      .from("goal_schedule_rules")
      .select("id")
      .eq("plan_id", planId)
      .eq("title", rDef.title)
      .maybeSingle();

    if (!existingRule) {
      const { error: ruleError } = await supabase
        .from("goal_schedule_rules")
        .insert({
          plan_id: planId,
          user_id: userId,
          title: rDef.title,
          days_of_week: rDef.daysOfWeek,
          start_time: rDef.startTime,
          end_time: rDef.endTime,
          duration_minutes: rDef.durationMinutes,
          monthly_night_hours: rDef.monthlyNightHours || {},
          task_category: rDef.category,
          escalation_profile: "standard",
        });

      if (ruleError) {
        console.warn(`Schedule rule notice (${rDef.title}):`, ruleError.message);
      }
      rulesCreated++;
    }
  }

  return {
    planId,
    isNew,
    areasCreated,
    objectivesCreated,
    keyResultsCreated,
    milestonesCreated,
    rulesCreated,
  };
}
