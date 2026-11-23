import Dexie, { Table } from "dexie";

export interface LocalOccurrence {
  id: string;
  rule_id: string | null;
  plan_id: string;
  user_id: string;
  key_result_id: string | null;
  date: string;
  start_at: string;
  end_at: string;
  title: string;
  task_category: string;
  target_value: number;
  actual_value: number;
  unit: string;
  status: "pending" | "in_progress" | "done" | "partial" | "missed" | "skipped" | "carried";
  carried_from_id: string | null;
  carry_count: number;
  skip_reason: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  synced?: number; // 1 = synced, 0 = local changes pending
}

export interface LocalProgressEvent {
  id: string;
  user_id: string;
  plan_id: string | null;
  occurrence_id: string | null;
  key_result_id: string | null;
  event_type: string;
  delta_value: number;
  idempotency_key: string;
  metadata: Record<string, any>;
  device_id: string | null;
  occurred_at: string;
  synced_at: string | null;
  synced: number; // 0 = unsynced in outbox, 1 = synced with server
}

export interface LocalPlanCache {
  key: string; // e.g. "active_plan" or "user_profile"
  data: any;
  cached_at: string;
}

export class GoalsDatabase extends Dexie {
  occurrences!: Table<LocalOccurrence, string>;
  outboxEvents!: Table<LocalProgressEvent, string>;
  planCache!: Table<LocalPlanCache, string>;

  constructor() {
    super("GoalsCommandCenterDB");
    this.version(1).stores({
      occurrences: "id, date, status, user_id, plan_id, start_at, task_category",
      outboxEvents: "id, idempotency_key, synced, occurred_at",
      planCache: "key",
    });
  }
}

export const goalsDb = typeof window !== "undefined" ? new GoalsDatabase() : null;
