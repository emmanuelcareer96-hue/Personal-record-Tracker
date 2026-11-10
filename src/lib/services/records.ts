import { createClient } from "@/lib/supabase/server";
import { CreateRecordInput, createRecordSchema } from "@/lib/validations/records";
import { getUtcBoundsForLocalDate } from "@/lib/utils/dates";
import { EnrichedRecord, DayMetrics, Category, RecordType } from "@/types/records";
import { format, subDays, parseISO } from "date-fns";
import { toZonedTime } from "date-fns-tz";

export const DEMO_USER_ID = "d0000000-0000-0000-0000-000000000001";

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "a0000000-0000-0000-0000-000000000001", user_id: DEMO_USER_ID, type: "task", name: "Work Projects", color: "#3b82f6", is_archived: false, created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" },
  { id: "a0000000-0000-0000-0000-000000000002", user_id: DEMO_USER_ID, type: "task", name: "Personal Errands", color: "#10b981", is_archived: false, created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" },
  { id: "a0000000-0000-0000-0000-000000000003", user_id: DEMO_USER_ID, type: "habit", name: "Fitness & Health", color: "#ef4444", is_archived: false, created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" },
  { id: "a0000000-0000-0000-0000-000000000004", user_id: DEMO_USER_ID, type: "habit", name: "Reading & Learning", color: "#8b5cf6", is_archived: false, created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" },
  { id: "a0000000-0000-0000-0000-000000000005", user_id: DEMO_USER_ID, type: "time", name: "Deep Coding", color: "#06b6d4", is_archived: false, created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" },
  { id: "a0000000-0000-0000-0000-000000000006", user_id: DEMO_USER_ID, type: "time", name: "Team Syncs", color: "#f59e0b", is_archived: false, created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" },
  { id: "a0000000-0000-0000-0000-000000000007", user_id: DEMO_USER_ID, type: "money", name: "Food & Dining", color: "#f97316", is_archived: false, created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" },
  { id: "a0000000-0000-0000-0000-000000000008", user_id: DEMO_USER_ID, type: "money", name: "Salary & Consulting", color: "#16a34a", is_archived: false, created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" },
  { id: "a0000000-0000-0000-0000-000000000009", user_id: DEMO_USER_ID, type: "journal", name: "Daily Reflection", color: "#a855f7", is_archived: false, created_at: "2026-11-01T00:00:00Z", updated_at: "2026-11-01T00:00:00Z" },
];

function generateSeedDemoRecords(): EnrichedRecord[] {
  const records: EnrichedRecord[] = [];
  const now = new Date();

  // Populate last 30 days so the calendar heatmap and weekly summaries are rich
  for (let offset = 0; offset <= 30; offset++) {
    const d = subDays(now, offset);
    const dateStr = format(d, "yyyy-MM-dd");
    const ts = `${dateStr}T10:00:00.000Z`;

    // Task 1
    records.push({
      id: `seed-task-1-${offset}`,
      user_id: DEMO_USER_ID,
      type: "task",
      category_id: DEFAULT_CATEGORIES[0].id,
      occurred_at: ts,
      title: offset === 0 ? "Review project deliverables" : `Complete sprint sprint task #${offset}`,
      numeric_value: null,
      unit: null,
      status: offset % 3 === 0 ? "todo" : "done",
      payload: { priority: offset % 2 === 0 ? "high" : "medium" },
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
      category: DEFAULT_CATEGORIES[0],
    });

    // Habit
    records.push({
      id: `seed-habit-${offset}`,
      user_id: DEMO_USER_ID,
      type: "habit",
      category_id: DEFAULT_CATEGORIES[2].id,
      occurred_at: `${dateStr}T08:00:00.000Z`,
      title: "Morning 30-min Workout",
      numeric_value: 1,
      unit: "session",
      status: null,
      payload: { target_daily: 1 },
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
      category: DEFAULT_CATEGORIES[2],
    });

    // Time log
    records.push({
      id: `seed-time-${offset}`,
      user_id: DEMO_USER_ID,
      type: "time",
      category_id: DEFAULT_CATEGORIES[4].id,
      occurred_at: `${dateStr}T14:00:00.000Z`,
      title: "Core feature development",
      numeric_value: 90 + (offset % 4) * 30,
      unit: "minutes",
      status: null,
      payload: { duration_minutes: 90 + (offset % 4) * 30 },
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
      category: DEFAULT_CATEGORIES[4],
    });

    // Money
    if (offset % 2 === 0) {
      records.push({
        id: `seed-money-${offset}`,
        user_id: DEMO_USER_ID,
        type: "money",
        category_id: DEFAULT_CATEGORIES[6].id,
        occurred_at: `${dateStr}T12:30:00.000Z`,
        title: "Team lunch & coffee",
        numeric_value: 18.5 + (offset % 5) * 4,
        unit: "USD",
        status: null,
        payload: { transaction_type: "expense" },
        deleted_at: null,
        created_at: ts,
        updated_at: ts,
        category: DEFAULT_CATEGORIES[6],
      });
    }

    // Journal
    if (offset % 3 === 0) {
      records.push({
        id: `seed-journal-${offset}`,
        user_id: DEMO_USER_ID,
        type: "journal",
        category_id: DEFAULT_CATEGORIES[8].id,
        occurred_at: `${dateStr}T20:00:00.000Z`,
        title: `Evening reflection - Day ${offset}`,
        numeric_value: null,
        unit: null,
        status: null,
        payload: { mood: (offset % 3) + 3, body: "Great progress today on tracking personal goals." },
        deleted_at: null,
        created_at: ts,
        updated_at: ts,
        category: DEFAULT_CATEGORIES[8],
      });
    }
  }

  return records;
}

// In-memory store used when Supabase is in demo/fallback mode
export const inMemoryDemoRecords: EnrichedRecord[] = generateSeedDemoRecords();

export async function getUserProfile(userId: string) {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select("timezone, week_start_day, currency, subscription_status, trial_ends_at, plan_id, billing_provider, customer_id")
      .eq("id", userId)
      .single();

    if (data) return data;
  } catch {
    // Supabase offline/mock
  }

  return {
    timezone: "America/New_York",
    week_start_day: 1,
    currency: "USD",
    subscription_status: "trialing",
    trial_ends_at: null,
    plan_id: "trial",
    billing_provider: "stripe",
    customer_id: null,
  };
}

export async function getUserCategories(userId: string, type?: RecordType): Promise<Category[]> {
  try {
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
    if (!error && data && data.length > 0) {
      return data as Category[];
    }

    // If user has no categories in database, seed starter categories immediately
    if (!error && (!data || data.length === 0)) {
      const starters = [
        { user_id: userId, type: "task", name: "Work Projects", color: "#3b82f6" },
        { user_id: userId, type: "task", name: "Personal Errands", color: "#10b981" },
        { user_id: userId, type: "habit", name: "Fitness & Health", color: "#ef4444" },
        { user_id: userId, type: "habit", name: "Reading & Learning", color: "#8b5cf6" },
        { user_id: userId, type: "time", name: "Deep Work", color: "#06b6d4" },
        { user_id: userId, type: "time", name: "Team Syncs", color: "#f59e0b" },
        { user_id: userId, type: "money", name: "Food & Dining", color: "#f97316" },
        { user_id: userId, type: "money", name: "Salary & Consulting", color: "#16a34a" },
        { user_id: userId, type: "journal", name: "Daily Reflection", color: "#a855f7" },
      ];
      const { data: inserted } = await (supabase.from("categories") as any)
        .insert(starters)
        .select();

      if (inserted && inserted.length > 0) {
        if (type) {
          return inserted.filter((c: any) => c.type === type) as Category[];
        }
        return inserted as Category[];
      }
    }
  } catch {
    // Fallback to defaults
  }

  if (type) {
    return DEFAULT_CATEGORIES.filter((c) => c.type === type);
  }
  return DEFAULT_CATEGORIES;
}

export async function getDayRecords(
  userId: string,
  localDateStr: string,
  timezone: string
): Promise<{ records: EnrichedRecord[]; metrics: DayMetrics }> {
  const { startUtc, endUtc } = getUtcBoundsForLocalDate(localDateStr, timezone);

  try {
    const supabase = await createClient();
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

    if (!error && data && data.length > 0) {
      const records = (data || []) as unknown as EnrichedRecord[];
      const metrics = calculateDayMetrics(records);
      return { records, metrics };
    }
  } catch {
    // Fallback to demo store
  }

  // Filter in-memory demo records matching this date window
  const startMs = new Date(startUtc).getTime();
  const endMs = new Date(endUtc).getTime();

  const matching = inMemoryDemoRecords.filter((r) => {
    if (r.deleted_at) return false;
    const occMs = new Date(r.occurred_at).getTime();
    return occMs >= startMs && occMs < endMs;
  });

  const metrics = calculateDayMetrics(matching);
  return { records: matching, metrics };
}

export async function getAllRecords(
  userId: string,
  options?: {
    limit?: number;
    offset?: number;
    type?: RecordType;
  }
): Promise<{ records: EnrichedRecord[]; total: number }> {
  const limit = options?.limit ?? 100;
  const offset = options?.offset ?? 0;

  try {
    const supabase = await createClient();
    let query = supabase
      .from("records")
      .select(
        `
        *,
        category:categories(id, user_id, type, name, color, is_archived, created_at, updated_at)
      `,
        { count: "exact" }
      )
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("occurred_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (options?.type) {
      query = query.eq("type", options.type);
    }

    const { data, count, error } = await query;
    if (!error && data && data.length > 0) {
      return {
        records: (data || []) as unknown as EnrichedRecord[],
        total: count ?? data.length,
      };
    }
  } catch {
    // Fallback to in-memory store
  }

  let filtered = inMemoryDemoRecords.filter((r) => !r.deleted_at);
  if (options?.type) {
    filtered = filtered.filter((r) => r.type === options.type);
  }

  const sorted = [...filtered].sort(
    (a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime()
  );

  return {
    records: sorted.slice(offset, offset + limit),
    total: sorted.length,
  };
}

export function calculateDayMetrics(records: EnrichedRecord[]): DayMetrics {
  const tasks = records.filter((r) => r.type === "task");
  const habits = records.filter((r) => r.type === "habit");
  const timeLogs = records.filter((r) => r.type === "time");
  const moneyLogs = records.filter((r) => r.type === "money");
  const journalLogs = records.filter((r) => r.type === "journal");

  const completedTasks = tasks.filter((t) => t.status === "done").length;
  const doingTasks = tasks.filter((t) => t.status === "doing").length;
  const todoTasks = tasks.filter((t) => t.status === "todo" || !t.status).length;
  const taskRate = tasks.length > 0 ? completedTasks / tasks.length : 0;

  const highPriority = tasks.filter((t) => (t.payload as any)?.priority === "high").length;
  const medPriority = tasks.filter((t) => (t.payload as any)?.priority === "medium").length;
  const lowPriority = tasks.filter((t) => (t.payload as any)?.priority === "low").length;

  const completedHabits = habits.reduce((acc, h) => {
    const val = Number(h.numeric_value) || 0;
    return acc + (val > 0 ? 1 : 0);
  }, 0);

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

function getLocalDateStr(isoString: string, timezone: string = "UTC"): string {
  try {
    return format(toZonedTime(parseISO(isoString), timezone), "yyyy-MM-dd");
  } catch {
    return isoString.substring(0, 10);
  }
}

async function triggerRollupRecompute(supabase: any, userId: string, targetDate: string): Promise<void> {
  try {
    await supabase.rpc("compute_user_rollups", {
      p_user_id: userId,
      p_target_date: targetDate,
    });
  } catch {
    // Non-blocking rollup recompute
  }
}

export async function createNewRecord(
  userId: string,
  rawInput: CreateRecordInput,
  timezone: string = "UTC"
): Promise<EnrichedRecord> {
  const parsed = createRecordSchema.parse(rawInput);
  const occurredAt = parsed.occurred_at || new Date().toISOString();
  let resolvedCategoryId = parsed.category_id || null;

  // If category_id was not a UUID but rawInput had a string slug (like "cat-work"), attempt to map it
  if (!resolvedCategoryId && typeof (rawInput as any).category_id === "string") {
    const rawCat = (rawInput as any).category_id.trim();
    if (rawCat) {
      const slugMap: Record<string, string> = {
        "cat-work": "Work Projects",
        "cat-personal": "Personal Errands",
        "cat-health": "Fitness & Health",
        "cat-reading": "Reading & Learning",
        "cat-code": "Deep Work",
        "cat-meeting": "Team Syncs",
        "cat-food": "Food & Dining",
        "cat-salary": "Salary & Consulting",
        "cat-journal": "Daily Reflection",
      };
      const targetName = slugMap[rawCat] || rawCat;
      try {
        const supabase = await createClient();
        const { data: match } = await (supabase.from("categories") as any)
          .select("id")
          .eq("user_id", userId)
          .ilike("name", targetName)
          .limit(1)
          .maybeSingle();
        if (match?.id) {
          resolvedCategoryId = match.id;
        }
      } catch {
        // Ignored
      }
    }
  }

  try {
    const supabase = await createClient();
    const { data, error } = await (supabase as any)
      .from("records")
      .insert({
        user_id: userId,
        type: parsed.type,
        category_id: resolvedCategoryId,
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

    if (!error && data) {
      const targetDate = getLocalDateStr(occurredAt, timezone);
      await triggerRollupRecompute(supabase, userId, targetDate);
      return data as unknown as EnrichedRecord;
    }
  } catch {
    // Fallback to in-memory store
  }

  // Insert into in-memory store
  const matchedCat = DEFAULT_CATEGORIES.find((c) => c.id === resolvedCategoryId) || null;
  const newRec: EnrichedRecord = {
    id: `local-rec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    user_id: userId,
    type: parsed.type,
    category_id: resolvedCategoryId,
    occurred_at: occurredAt,
    title: parsed.title.trim(),
    numeric_value: parsed.numeric_value !== undefined ? parsed.numeric_value : null,
    unit: parsed.unit || null,
    status: parsed.status || null,
    payload: (parsed.payload as any) || {},
    deleted_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    category: matchedCat,
  };

  inMemoryDemoRecords.unshift(newRec);
  return newRec;
}

export async function updateExistingRecord(
  userId: string,
  recordId: string,
  updates: Partial<CreateRecordInput>,
  timezone: string = "UTC"
): Promise<EnrichedRecord> {
  try {
    const supabase = await createClient();
    
    // Fetch old record occurred_at first to detect date changes
    let oldOccurredAt: string | null = null;
    try {
      const { data: oldRec } = await (supabase as any)
        .from("records")
        .select("occurred_at")
        .eq("id", recordId)
        .eq("user_id", userId)
        .single();
      if (oldRec) oldOccurredAt = oldRec.occurred_at;
    } catch {
      // Non-blocking
    }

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

    if (!error && data) {
      const newDate = getLocalDateStr(data.occurred_at, timezone);
      await triggerRollupRecompute(supabase, userId, newDate);
      if (oldOccurredAt) {
        const oldDate = getLocalDateStr(oldOccurredAt, timezone);
        if (oldDate !== newDate) {
          await triggerRollupRecompute(supabase, userId, oldDate);
        }
      }
      return data as unknown as EnrichedRecord;
    }
  } catch {
    // Fallback to in-memory store
  }

  const existingIdx = inMemoryDemoRecords.findIndex((r) => r.id === recordId);
  if (existingIdx !== -1) {
    const curr = inMemoryDemoRecords[existingIdx];
    const updated: EnrichedRecord = {
      ...curr,
      title: updates.title !== undefined ? updates.title.trim() : curr.title,
      status: updates.status !== undefined ? updates.status : curr.status,
      numeric_value: updates.numeric_value !== undefined ? updates.numeric_value : curr.numeric_value,
      unit: updates.unit !== undefined ? updates.unit : curr.unit,
      category_id: updates.category_id !== undefined ? updates.category_id : curr.category_id,
      payload: updates.payload !== undefined ? (updates.payload as any) : curr.payload,
      updated_at: new Date().toISOString(),
    };
    inMemoryDemoRecords[existingIdx] = updated;
    return updated;
  }

  throw new Error("Record not found");
}

export async function softDeleteRecord(
  userId: string,
  recordId: string,
  timezone: string = "UTC"
): Promise<void> {
  try {
    const supabase = await createClient();
    const { data: oldRec } = await (supabase as any)
      .from("records")
      .select("occurred_at")
      .eq("id", recordId)
      .eq("user_id", userId)
      .single();

    const { error } = await (supabase as any)
      .from("records")
      .update({
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", recordId)
      .eq("user_id", userId);

    if (!error) {
      if (oldRec?.occurred_at) {
        const targetDate = getLocalDateStr(oldRec.occurred_at, timezone);
        await triggerRollupRecompute(supabase, userId, targetDate);
      }
      return;
    }
  } catch {
    // Fallback to in-memory
  }

  const existing = inMemoryDemoRecords.find((r) => r.id === recordId);
  if (existing) {
    existing.deleted_at = new Date().toISOString();
  }
}
