import { goalsDb, LocalProgressEvent } from "./db";

export interface QueueProgressEventInput {
  userId: string;
  planId?: string | null;
  occurrenceId?: string | null;
  keyResultId?: string | null;
  eventType: string;
  deltaValue?: number;
  metadata?: Record<string, any>;
  deviceId?: string | null;
}

/**
 * Generates an idempotent unique key: <userId>_<eventType>_<occurrenceId>_<timestamp>_<rand>
 */
export function generateIdempotencyKey(
  userId: string,
  eventType: string,
  occurrenceId?: string | null
): string {
  const timestamp = Date.now();
  const rand = Math.random().toString(36).substring(2, 9);
  return `${userId}:${eventType}:${occurrenceId || "global"}:${timestamp}:${rand}`;
}

/**
 * Queues a progress event into the local Dexie outbox and triggers background flush if online.
 */
export async function queueProgressEvent(
  input: QueueProgressEventInput
): Promise<LocalProgressEvent | null> {
  if (!goalsDb) return null;

  const eventId = crypto.randomUUID();
  const idempotencyKey = generateIdempotencyKey(
    input.userId,
    input.eventType,
    input.occurrenceId
  );
  const nowIso = new Date().toISOString();

  const event: LocalProgressEvent = {
    id: eventId,
    user_id: input.userId,
    plan_id: input.planId || null,
    occurrence_id: input.occurrenceId || null,
    key_result_id: input.keyResultId || null,
    event_type: input.eventType,
    delta_value: input.deltaValue ?? 1,
    idempotency_key: idempotencyKey,
    metadata: input.metadata || {},
    device_id: input.deviceId || null,
    occurred_at: nowIso,
    synced_at: null,
    synced: 0,
  };

  await goalsDb.outboxEvents.put(event);

  // If online, flush immediately in the background
  if (typeof navigator !== "undefined" && navigator.onLine) {
    flushOutbox().catch((err) => {
      console.warn("Outbox flush failed (will retry):", err);
    });
  }

  return event;
}

let isFlushing = false;

/**
 * Flushes all pending outbox events to the server.
 */
export async function flushOutbox(): Promise<{ syncedCount: number; errors: number }> {
  if (!goalsDb || isFlushing) {
    return { syncedCount: 0, errors: 0 };
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { syncedCount: 0, errors: 0 };
  }

  isFlushing = true;

  try {
    const unsyncedEvents = await goalsDb.outboxEvents
      .where("synced")
      .equals(0)
      .sortBy("occurred_at");

    if (unsyncedEvents.length === 0) {
      return { syncedCount: 0, errors: 0 };
    }

    const response = await fetch("/api/goals/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ events: unsyncedEvents }),
    });

    if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status}`);
    }

    const result = await response.json();
    const syncedIds: string[] = result.syncedIds || unsyncedEvents.map((e) => e.id);

    const nowIso = new Date().toISOString();
    await goalsDb.transaction("rw", goalsDb.outboxEvents, async () => {
      for (const id of syncedIds) {
        await goalsDb?.outboxEvents.update(id, {
          synced: 1,
          synced_at: nowIso,
        });
      }
    });

    return { syncedCount: syncedIds.length, errors: 0 };
  } catch (error) {
    console.warn("Error syncing outbox events:", error);
    return { syncedCount: 0, errors: 1 };
  } finally {
    isFlushing = false;
  }
}

/**
 * Initializes automatic background sync listeners on online and visibilitychange events.
 */
export function initOutboxSyncListeners(): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleOnline = () => {
    flushOutbox().catch(console.warn);
  };

  const handleVisibility = () => {
    if (document.visibilityState === "visible") {
      flushOutbox().catch(console.warn);
    }
  };

  window.addEventListener("online", handleOnline);
  document.addEventListener("visibilitychange", handleVisibility);

  // Initial trigger
  if (navigator.onLine) {
    flushOutbox().catch(console.warn);
  }

  return () => {
    window.removeEventListener("online", handleOnline);
    document.removeEventListener("visibilitychange", handleVisibility);
  };
}
