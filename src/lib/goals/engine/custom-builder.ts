import { PlanTemplateDefinition, EMMANUEL_2027_TEMPLATE } from "../templates/emmanuel-2027";

export interface CustomPlanBuilderInput {
  slug: string;
  title: string;
  vision: string;
  year: number;
  ownerName: string;
  areaKey: "business" | "financial" | "health" | "spiritual" | "material";
  keyResults: Array<{
    title: string;
    unit: string;
    targetTotal: number;
  }>;
  milestones: Array<{
    targetDate: string;
    rankCode: string;
    rankName: string;
    mainAchievement: string;
  }>;
}

const AREA_METADATA: Record<
  CustomPlanBuilderInput["areaKey"],
  { name: string; color: string }
> = {
  business: { name: "Business & Career", color: "#10b981" },
  financial: { name: "Financial & Wealth", color: "#6366f1" },
  health: { name: "Health & Vitality", color: "#06b6d4" },
  spiritual: { name: "Spiritual & Growth", color: "#8b5cf6" },
  material: { name: "Material & Impact", color: "#f59e0b" },
};

/**
 * Compiles a custom subscriber form submission into a full PlanTemplateDefinition
 * compatible with the Goal Plan Engine (instantiateGoalPlan).
 */
export function buildCustomPlanTemplate(
  input: CustomPlanBuilderInput
): PlanTemplateDefinition {
  const year = input.year || 2027;
  const meta = AREA_METADATA[input.areaKey] || AREA_METADATA.business;

  return {
    slug: input.slug,
    title: input.title,
    vision: input.vision,
    ownerInfo: {
      name: input.ownerName || "Subscriber",
      phone: "",
      email: "",
      sponsor: "",
      upline: "",
      uplineDirector: "",
      finalRank: input.milestones[input.milestones.length - 1]?.rankName || "Year-End Target",
      totalTeams: 0,
      totalDownlines: 0,
      totalProspects: 0,
      totalIncomeUsd: 0,
      totalBibleChapters: 0,
      totalPrayerHours: 0,
      totalBooks: 0,
    },
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
    launchWeekend: {
      startDate: `${year}-01-01`,
      endDate: `${year}-01-03`,
      focus: "Annual plan setup, goal alignment, and baseline scheduling.",
    },
    areas: [
      {
        key: input.areaKey,
        name: meta.name,
        color: meta.color,
        objectives: [
          {
            title: `${year} Primary Focus: ${input.title}`,
            keyResults: input.keyResults.map((kr, idx) => {
              const monthlyEven = Math.ceil(kr.targetTotal / 12);
              const weeklyEven = Math.ceil(monthlyEven / 4);
              const dailyEven = Math.ceil(monthlyEven / 30);
              return {
                slug: `custom-kr-${idx + 1}`,
                title: kr.title,
                metricType: "counter",
                unit: kr.unit || "units",
                targetTotal: kr.targetTotal,
                isCumulative: true,
                statedMonthlyValues: Array(12).fill(monthlyEven),
                statedWeeklyValues: Array(12).fill(weeklyEven),
                statedDailyValues: Array(12).fill(dailyEven),
              };
            }),
          },
        ],
      },
    ],
    milestones: input.milestones.map((m) => ({
      targetDate: m.targetDate,
      rankCode: m.rankCode || "MS",
      rankName: m.rankName,
      mainAchievement: m.mainAchievement,
      nextAction: "Review milestone progress",
    })),
    materialGoals: [],
    eventPlan: {
      theme: "Annual Flagship Milestone",
      month: "November",
      timeline: [],
    },
    timetableRules: EMMANUEL_2027_TEMPLATE.timetableRules.slice(0, 4), // Starter daily rhythm
  };
}
