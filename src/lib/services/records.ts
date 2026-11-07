import { createClient } from "@/lib/supabase/server";
import { CreateRecordInput, createRecordSchema } from "@/lib/validations/records";
import { getUtcBoundsForLocalDate, getTodayDateInTimezone } from "@/lib/utils/dates";
import { EnrichedRecord, DayMetrics, Category, RecordType } from "@/types/records";

export async function getUserProfile(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("timezone, week_start_day, currency")
    .eq("id", userId)
    .single();

  return data || { timezone: "UTC", week_start_day: 1, currency: "USD" };
}

export async function getUserCategories(userId: string, type?: RecordType): Promise<Category[]> {
  const supabase = await createClient();
  let query = supabase
    .from("categories")
    .select("*")
    .eq("user_id", userId)
    .eq("is_archived", false)
    .order("name", { ascending: true });

  if (type) {
    query = query.eq("type", type);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Error fetching categories:", error);
    return [];
  }
  return (data as Category[]) || [];
}

export async function getDayRecords(
  userId: string,
  localDateStr: string,
  timezone: string
): Promise<{ records: EnrichedRecord[]; metrics: DayMetrics }> {
  const supabase = await createClient();
  const { startUtc, endUtc } = getUtcBoundsForLocalDate(localDateStr, timezone);

  const { data, error } = await supabase
    .from("records")
    .select(`
      *,
      category:categories(id, user_id, type, name, color, is_archived, created_at, updated_at)
    `)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .gte("occurred_at", startUtc)
    .lt("occurred_at", endUtc)
    .order("occurred_at", { ascending: true });

  if (error) {
    console.error("Error fetching records:", error);
    throw new Error(error.message);
  }

  const records = (data || []) as unknown as EnrichedRecord[];
  const metrics = calculateDayMetrics(records);

  return { records, metrics };
}

export function calculateDayMetrics(records: EnrichedRecord[]): DayMetrics {
  const tasks = records.filter((r) => r.type === "task");
  const habits = records.filter((r) => r.type === "habit");
  const timeLogs = records.filter((r) => r.type === "time");
  const moneyLogs = records.filter((r) => r.type === "money");
  const journalLogs = records.filter((r) => r.type === "journal");

  const completedTasks = tasks.filter((t) => t.status === "done").length;
  const doingTasks = tasks.filter((t) => t.status === "doing").length;
  const todoTasks = tasks.filter((t) => t.status === "todo").length;
  const taskRate = tasks.length > 0 ? completedTasks / tasks.length : 0;

  const highPriority = tasks.filter((t) => (t.payload as any)?.priority === "high").length;
  const medPriority = tasks.filter((t) => (t.payload as any)?.priority === "medium").length;
  const lowPriority = tasks.filter((t) => (t.payload as any)?.priority === "low").length;

  const completedHabits = habits.filter(
    (h) => h.status === "done" || (h.numeric_value && h.numeric_value > 0)
  ).length;

  let totalMinutes = 0;
  const timeByCategory: { [cat: string]: number } = {};
  timeLogs.forEach((tl) => {
    const mins = Number(tl.numeric_value) || 0;
    totalMinutes += mins;
    const catName = tl.category?.name || "Uncategorized";
    timeByCategory[catName] = (timeByCategory[catName] || 0) + mins;
  });

  let income = 0;
  let expense = 0;
  const moneyByCategory: { [cat: string]: number } = {};
  moneyLogs.forEach((m) => {
    const amount = Number(m.numeric_value) || 0;
    const isIncome = (m.payload as any)?.transaction_type === "income";
    if (isIncome) {
      income += amount;
    } else {
      expense += amount;
      const catName = m.category?.name || "Uncategorized";
      moneyByCategory[catName] = (moneyByCategory[catName] || 0) + amount;
    }
  });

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
    tasks: {
      total: tasks.length,
      completed: completedTasks,
      doing: doingTasks,
      todo: todoTasks,
      completion_rate: Math.round(taskRate * 100) / 100,
      by_priority: {
        high: highPriority,
        medium: medPriority,
        low: lowPriority,
      },
    },
    habits: {
      total_logged: habits.length,
      completed_count: completedHabits,
    },
    time: {
      total_minutes: totalMinutes,
      total_hours: Math.round((totalMinutes / 60) * 10) / 10,
      by_category: timeByCategory,
    },
    money: {
      income,
      expense,
      net: income - expense,
      by_category: moneyByCategory,
    },
    journal: {
      count: journalLogs.length,
      average_mood: moodCount > 0 ? Math.round((moodSum / moodCount) * 10) / 10 : null,
    },
  };
}

export async function createNewRecord(
  userId: string,
  rawInput: CreateRecordInput,
  timezone: string = "UTC"
): Promise<EnrichedRecord> {
  const parsed = createRecordSchema.parse(rawInput);
  const supabase = await createClient();

  const occurredAt = parsed.occurred_at || new Date().toISOString();

  const { data, error } = await (supabase as any)
    .from("records")
    .insert({
      user_id: userId,
      type: parsed.type,
      category_id: parsed.category_id || null,
      occurred_at: occurredAt,
      title: parsed.title.trim(),
      numeric_value: parsed.numeric_value !== undefined ? parsed.numeric_value : null,
      unit: parsed.unit || null,
      status: parsed.status || null,
      payload: (parsed.payload as any) || {},
    } as any)
    .select(`
      *,
      category:categories(id, user_id, type, name, color, is_archived, created_at, updated_at)
    `)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  // Trigger non-blocking rollup recomputation for the affected date
  try {
    const targetDate = getTodayDateInTimezone(timezone);
    await (supabase as any).rpc("compute_user_rollups", {
      p_user_id: userId,
      p_target_date: targetDate,
    });
  } catch (rpcErr) {
    // If stored procedure fails in dev/test, don't block the user write
    console.warn("Rollup RPC warning:", rpcErr);
  }

  return data as unknown as EnrichedRecord;
}

export async function updateExistingRecord(
  userId: string,
  recordId: string,
  updates: Partial<CreateRecordInput>,
  timezone: string = "UTC"
): Promise<EnrichedRecord> {
  const supabase = await createClient();

  const updatePayload: Record<string, any> = {
    updated_at: new Date().toISOString(),
  };

  if (updates.title !== undefined) updatePayload.title = updates.title.trim();
  if (updates.status !== undefined) updatePayload.status = updates.status;
  if (updates.numeric_value !== undefined) updatePayload.numeric_value = updates.numeric_value;
  if (updates.unit !== undefined) updatePayload.unit = updates.unit;
  if (updates.category_id !== undefined) updatePayload.category_id = updates.category_id;
  if (updates.payload !== undefined) updatePayload.payload = updates.payload;
  if (updates.occurred_at !== undefined) updatePayload.occurred_at = updates.occurred_at;

  const { data, error } = await (supabase as any)
    .from("records")
    .update(updatePayload)
    .eq("id", recordId)
    .eq("user_id", userId)
    .select(`
      *,
      category:categories(id, user_id, type, name, color, is_archived, created_at, updated_at)
    `)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  try {
    const targetDate = getTodayDateInTimezone(timezone);
    await (supabase as any).rpc("compute_user_rollups", {
      p_user_id: userId,
      p_target_date: targetDate,
    });
  } catch (rpcErr) {
    console.warn("Rollup RPC warning:", rpcErr);
  }

  return data as unknown as EnrichedRecord;
}

export async function softDeleteRecord(
  userId: string,
  recordId: string,
  timezone: string = "UTC"
): Promise<void> {
  const supabase = await createClient();

  const { error } = await (supabase as any)
    .from("records")
    .update({
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", recordId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  try {
    const targetDate = getTodayDateInTimezone(timezone);
    await (supabase as any).rpc("compute_user_rollups", {
      p_user_id: userId,
      p_target_date: targetDate,
    });
  } catch (rpcErr) {
    console.warn("Rollup RPC warning:", rpcErr);
  }
}
