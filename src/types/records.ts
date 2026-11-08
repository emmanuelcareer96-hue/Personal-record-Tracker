import type { Database } from "./database";
export type { RecordType, RecordStatus, PeriodType } from "./database";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type RecordItem = Database["public"]["Tables"]["records"]["Row"];
export type Summary = Database["public"]["Tables"]["summaries"]["Row"];
export type Goal = Database["public"]["Tables"]["goals"]["Row"];
export type RecurringRule = Database["public"]["Tables"]["recurring_rules"]["Row"];

export interface TaskPayload {
  priority: "low" | "medium" | "high";
  due_date?: string | null;
}

export interface HabitPayload {
  target_daily: number;
  target_weekly: number;
  habit_type: "boolean" | "count";
}

export interface TimePayload {
  activity: string;
  start_time?: string;
  end_time?: string;
  duration_minutes: number;
}

export interface MoneyPayload {
  transaction_type: "income" | "expense";
  note?: string;
}

export interface JournalPayload {
  mood?: 1 | 2 | 3 | 4 | 5 | null;
  body?: string;
}

export type RecordPayload =
  | TaskPayload
  | HabitPayload
  | TimePayload
  | MoneyPayload
  | JournalPayload;

export interface DayMetrics {
  tasks: {
    total: number;
    completed: number;
    doing: number;
    todo: number;
    completion_rate: number;
    by_priority: {
      high: number;
      medium: number;
      low: number;
    };
  };
  habits: {
    total_logged: number;
    completed_count: number;
  };
  time: {
    total_minutes: number;
    total_hours: number;
    by_category: { [category: string]: number };
  };
  money: {
    income: number;
    expense: number;
    net: number;
    by_category: { [category: string]: number };
  };
  journal: {
    count: number;
    average_mood: number | null;
  };
}

export interface EnrichedRecord extends Omit<RecordItem, "workspace_id"> {
  workspace_id?: string | null;
  category?: Category | null;
}
