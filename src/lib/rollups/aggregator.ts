import { EnrichedRecord, DayMetrics } from "@/types/records";
import { format, parseISO } from "date-fns";
import { toZonedTime } from "date-fns-tz";

export interface PeriodSummaryMetrics extends DayMetrics {
  records_count: number;
  habits: {
    total_logged: number;
    completed_count: number;
    completion_rate: number;
  };
  daily_breakdown?: {
    [dateStr: string]: {
      records_count: number;
      tasks_completed: number;
      hours: number;
      net_money: number;
      average_mood: number | null;
      intensity: number; // 0 = none, 1 = low, 2 = medium, 3 = high, 4 = very high
    };
  };
}

/**
 * Pure aggregation function calculating summary metrics from records
 */
export function aggregateRecords(records: EnrichedRecord[]): PeriodSummaryMetrics {
  const activeRecords = records.filter((r) => !r.deleted_at);

  const tasks = activeRecords.filter((r) => r.type === "task");
  const habits = activeRecords.filter((r) => r.type === "habit");
  const timeLogs = activeRecords.filter((r) => r.type === "time");
  const moneyLogs = activeRecords.filter((r) => r.type === "money");
  const journalLogs = activeRecords.filter((r) => r.type === "journal");

  // Tasks
  const completedTasks = tasks.filter((t) => t.status === "done").length;
  const doingTasks = tasks.filter((t) => t.status === "doing").length;
  const todoTasks = tasks.filter((t) => t.status === "todo").length;
  const taskCompletionRate =
    tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) / 100 : 0;

  const highPriority = tasks.filter((t) => (t.payload as any)?.priority === "high").length;
  const medPriority = tasks.filter((t) => (t.payload as any)?.priority === "medium").length;
  const lowPriority = tasks.filter((t) => (t.payload as any)?.priority === "low").length;

  // Habits
  const completedHabits = habits.filter(
    (h) => h.status === "done" || (h.numeric_value && Number(h.numeric_value) > 0)
  ).length;
  const habitCompletionRate =
    habits.length > 0 ? Math.round((completedHabits / habits.length) * 100) / 100 : 0;

  // Time
  let totalMinutes = 0;
  const timeByCategory: { [cat: string]: number } = {};
  timeLogs.forEach((t) => {
    const mins = Number(t.numeric_value) || 0;
    totalMinutes += mins;
    const cat = t.category?.name || "General";
    timeByCategory[cat] = (timeByCategory[cat] || 0) + mins;
  });

  // Money
  let income = 0;
  let expense = 0;
  const expenseByCategory: { [cat: string]: number } = {};
  moneyLogs.forEach((m) => {
    const amt = Number(m.numeric_value) || 0;
    const isIncome = (m.payload as any)?.transaction_type === "income";
    if (isIncome) {
      income += amt;
    } else {
      expense += amt;
      const cat = m.category?.name || "General";
      expenseByCategory[cat] = (expenseByCategory[cat] || 0) + amt;
    }
  });

  // Journal / Mood
  let moodSum = 0;
  let moodCount = 0;
  journalLogs.forEach((j) => {
    const mood = (j.payload as any)?.mood;
    if (typeof mood === "number") {
      moodSum += mood;
      moodCount++;
    }
  });

  return {
    records_count: activeRecords.length,
    tasks: {
      total: tasks.length,
      completed: completedTasks,
      doing: doingTasks,
      todo: todoTasks,
      completion_rate: taskCompletionRate,
      by_priority: {
        high: highPriority,
        medium: medPriority,
        low: lowPriority,
      },
    },
    habits: {
      total_logged: habits.length,
      completed_count: completedHabits,
      completion_rate: habitCompletionRate,
    },
    time: {
      total_minutes: totalMinutes,
      total_hours: Math.round((totalMinutes / 60) * 10) / 10,
      by_category: timeByCategory,
    },
    money: {
      income: Math.round(income * 100) / 100,
      expense: Math.round(expense * 100) / 100,
      net: Math.round((income - expense) * 100) / 100,
      by_category: expenseByCategory,
    },
    journal: {
      count: journalLogs.length,
      average_mood: moodCount > 0 ? Math.round((moodSum / moodCount) * 10) / 10 : null,
    },
  };
}

/**
 * Calculates a daily breakdown matrix for calendar heatmap rendering
 */
export function buildDailyHeatmapBreakdown(
  records: EnrichedRecord[],
  days: string[],
  timezone: string = "UTC"
): { [dateStr: string]: { records_count: number; intensity: number; average_mood: number | null } } {
  const result: { [dateStr: string]: { records_count: number; intensity: number; average_mood: number | null } } = {};

  // Initialize with zeros for every day
  days.forEach((day) => {
    result[day] = { records_count: 0, intensity: 0, average_mood: null };
  });

  // Map records to local dates in user timezone
  records.forEach((r) => {
    if (r.deleted_at) return;
    let dateKey: string;
    try {
      dateKey = format(toZonedTime(parseISO(r.occurred_at), timezone), "yyyy-MM-dd");
    } catch {
      dateKey = r.occurred_at.substring(0, 10);
    }
    if (result[dateKey]) {
      result[dateKey].records_count += 1;

      const mood = (r.payload as any)?.mood;
      if (typeof mood === "number") {
        result[dateKey].average_mood = mood;
      }
    }
  });

  // Compute intensity (0 to 4) based on activity volume
  Object.keys(result).forEach((day) => {
    const count = result[day].records_count;
    if (count === 0) result[day].intensity = 0;
    else if (count <= 2) result[day].intensity = 1;
    else if (count <= 4) result[day].intensity = 2;
    else if (count <= 7) result[day].intensity = 3;
    else result[day].intensity = 4;
  });

  return result;
}
