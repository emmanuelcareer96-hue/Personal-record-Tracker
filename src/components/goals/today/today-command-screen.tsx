"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { HeaderClock } from "./header-clock";
import { ProgressRings } from "./progress-rings";
import { MetricCounters } from "./metric-counters";
import { CurrentTaskBanner } from "./current-task-banner";
import { TimelineList } from "./timeline-list";
import { SkipReasonModal } from "./skip-reason-modal";
import { CarryoverBanner, CarryoverItem, RiskAlertItem } from "./carryover-banner";
import { goalsDb, LocalOccurrence } from "@/lib/goals/sync/db";
import {
  queueProgressEvent,
  initOutboxSyncListeners,
} from "@/lib/goals/sync/outbox";
import { getLocalDateString, getMonthFromDate } from "@/lib/goals/engine/dates";
import { MONTHLY_DAILY_PROSPECTS } from "@/lib/goals/engine/occurrences";
import { Loader2 } from "lucide-react";

interface TodayCommandScreenProps {
  userId: string;
  userRole?: string;
}

export function TodayCommandScreen({ userId, userRole: _userRole }: TodayCommandScreenProps) {
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateString());
  const [occurrences, setOccurrences] = useState<LocalOccurrence[]>([]);
  const [carryovers, setCarryovers] = useState<CarryoverItem[]>([]);
  const [alerts, setAlerts] = useState<RiskAlertItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [skipModalTask, setSkipModalTask] = useState<LocalOccurrence | null>(null);

  // Additional daily metrics state
  const [incomeToday, setIncomeToday] = useState<number>(0);

  // Monitor network status
  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const cleanupOutbox = initOutboxSyncListeners();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      cleanupOutbox();
    };
  }, []);

  // Update pending outbox count from Dexie
  const refreshOutboxCount = useCallback(async () => {
    if (!goalsDb) return;
    try {
      const count = await goalsDb.outboxEvents.where("synced").equals(0).count();
      setPendingSyncCount(count);
    } catch (e) {
      console.warn("Could not read outbox count:", e);
    }
  }, []);

  // Load occurrences for selected date (Dexie first, then server)
  const loadOccurrences = useCallback(
    async (dateStr: string) => {
      setLoading(true);

      // 1. Check local Dexie DB first (0ms offline-first)
      if (goalsDb) {
        try {
          const cached = await goalsDb.occurrences
            .where("date")
            .equals(dateStr)
            .sortBy("start_at");

          if (cached && cached.length > 0) {
            setOccurrences(cached);
            setLoading(false);
          }
        } catch (e) {
          console.warn("Dexie cache read error:", e);
        }
      }

      // 2. Fetch from server if online
      if (typeof navigator !== "undefined" && navigator.onLine) {
        try {
          const res = await fetch(`/api/goals/occurrences?date=${dateStr}`);
          if (res.ok) {
            const data = await res.json();
            const serverOccurrences: LocalOccurrence[] = data.occurrences || [];

            setOccurrences(serverOccurrences);

            // Mirror to Dexie
            if (goalsDb && serverOccurrences.length > 0) {
              await goalsDb.occurrences.bulkPut(serverOccurrences);
            }
          }

          // Fetch carryovers & risk alerts
          const carryRes = await fetch(`/api/goals/carryovers?date=${dateStr}`);
          if (carryRes.ok) {
            const carryData = await carryRes.json();
            setCarryovers(carryData.carryovers || []);
            setAlerts(carryData.alerts || []);
          }
        } catch (error) {
          console.warn("Server fetch failed, running on local cache:", error);
        }
      }

      await refreshOutboxCount();
      setLoading(false);
    },
    [refreshOutboxCount]
  );

  useEffect(() => {
    loadOccurrences(selectedDate);
  }, [selectedDate, loadOccurrences]);

  // Derived metrics from occurrences
  const month = useMonthFromDate(selectedDate);
  const targetDailyProspects = MONTHLY_DAILY_PROSPECTS[month] ?? 2;

  const prospectingOccurrences = occurrences.filter(
    (o) => o.task_category === "business_prospecting" || o.title.toLowerCase().includes("prospect")
  );
  const prospectsActual = prospectingOccurrences.reduce((acc, cur) => acc + (cur.actual_value || 0), 0);
  const prospectsTarget = Math.max(targetDailyProspects, prospectingOccurrences.reduce((acc, cur) => acc + cur.target_value, 0));

  const bibleOccurrences = occurrences.filter((o) => o.task_category === "spiritual_bible");
  const bibleActual = bibleOccurrences.reduce((acc, cur) => acc + (cur.actual_value || 0), 0);
  const bibleTarget = bibleOccurrences.reduce((acc, cur) => acc + cur.target_value, 0);

  const prayerOccurrences = occurrences.filter((o) => o.task_category === "spiritual_prayer");
  const prayerActualMinutes = prayerOccurrences.reduce((acc, cur) => acc + Math.round((cur.actual_value || 0) * 60), 0);

  const dayTotalCount = occurrences.length;
  const dayCompletedCount = occurrences.filter((o) => o.status === "done").length;
  const dayScore = dayTotalCount > 0 ? (dayCompletedCount / dayTotalCount) * 10 : 0;

  // Actions
  const handleStartTask = async (id: string) => {
    const updated = occurrences.map((o) =>
      o.id === id ? { ...o, status: "in_progress" as const } : o
    );
    setOccurrences(updated);

    if (goalsDb) {
      await goalsDb.occurrences.update(id, { status: "in_progress" });
    }

    const task = occurrences.find((o) => o.id === id);
    await queueProgressEvent({
      userId,
      planId: task?.plan_id,
      occurrenceId: id,
      keyResultId: task?.key_result_id,
      eventType: "task_started",
      deltaValue: 0,
      metadata: { title: task?.title },
    });

    await refreshOutboxCount();
  };

  const handleCompleteTask = async (id: string) => {
    const nowIso = new Date().toISOString();
    const updated = occurrences.map((o) => {
      if (o.id === id) {
        return {
          ...o,
          status: "done" as const,
          actual_value: o.target_value,
          completed_at: nowIso,
        };
      }
      return o;
    });
    setOccurrences(updated);

    const task = occurrences.find((o) => o.id === id);
    if (goalsDb) {
      await goalsDb.occurrences.update(id, {
        status: "done",
        actual_value: task?.target_value ?? 1,
        completed_at: nowIso,
      });
    }

    await queueProgressEvent({
      userId,
      planId: task?.plan_id,
      occurrenceId: id,
      keyResultId: task?.key_result_id,
      eventType: "task_completed",
      deltaValue: task?.target_value ?? 1,
      metadata: { title: task?.title },
    });

    await refreshOutboxCount();
  };

  const handleSnoozeTask = async (id: string) => {
    const task = occurrences.find((o) => o.id === id);
    if (!task) return;

    // Shift end time 10 mins
    const newEndMs = new Date(task.end_at).getTime() + 10 * 60 * 1000;
    const newEndIso = new Date(newEndMs).toISOString();

    const updated = occurrences.map((o) =>
      o.id === id ? { ...o, end_at: newEndIso } : o
    );
    setOccurrences(updated);

    if (goalsDb) {
      await goalsDb.occurrences.update(id, { end_at: newEndIso });
    }

    await queueProgressEvent({
      userId,
      occurrenceId: id,
      eventType: "task_snoozed",
      deltaValue: 10,
      metadata: { newEndIso },
    });

    await refreshOutboxCount();
  };

  const handleSkipConfirm = async (reason: string) => {
    if (!skipModalTask) return;
    const id = skipModalTask.id;

    const updated = occurrences.map((o) =>
      o.id === id ? { ...o, status: "skipped" as const, skip_reason: reason } : o
    );
    setOccurrences(updated);

    if (goalsDb) {
      await goalsDb.occurrences.update(id, {
        status: "skipped",
        skip_reason: reason,
      });
    }

    await queueProgressEvent({
      userId,
      occurrenceId: id,
      planId: skipModalTask.plan_id,
      keyResultId: skipModalTask.key_result_id,
      eventType: "task_skipped",
      deltaValue: 0,
      metadata: { title: skipModalTask.title, reason },
    });

    setSkipModalTask(null);
    await refreshOutboxCount();
  };

  const handleIncrementProspect = async () => {
    const targetBlock = occurrences.find(
      (o) => o.task_category === "business_prospecting" || o.title.toLowerCase().includes("prospect")
    );

    if (targetBlock) {
      const newActual = (targetBlock.actual_value || 0) + 1;
      const isDone = newActual >= targetBlock.target_value;

      const updated = occurrences.map((o) =>
        o.id === targetBlock.id
          ? {
              ...o,
              actual_value: newActual,
              status: isDone ? ("done" as const) : ("in_progress" as const),
            }
          : o
      );
      setOccurrences(updated);

      if (goalsDb) {
        await goalsDb.occurrences.update(targetBlock.id, {
          actual_value: newActual,
          status: isDone ? "done" : "in_progress",
        });
      }
    }

    await queueProgressEvent({
      userId,
      occurrenceId: targetBlock?.id,
      keyResultId: targetBlock?.key_result_id,
      eventType: "prospect_contacted",
      deltaValue: 1,
      metadata: { date: selectedDate },
    });

    await refreshOutboxCount();
  };

  const handleIncrementBible = async (count: number) => {
    const targetBlock = occurrences.find((o) => o.task_category === "spiritual_bible");

    if (targetBlock) {
      const newActual = (targetBlock.actual_value || 0) + count;
      const isDone = newActual >= targetBlock.target_value;

      const updated = occurrences.map((o) =>
        o.id === targetBlock.id
          ? {
              ...o,
              actual_value: newActual,
              status: isDone ? ("done" as const) : ("in_progress" as const),
            }
          : o
      );
      setOccurrences(updated);

      if (goalsDb) {
        await goalsDb.occurrences.update(targetBlock.id, {
          actual_value: newActual,
          status: isDone ? "done" : "in_progress",
        });
      }
    }

    await queueProgressEvent({
      userId,
      occurrenceId: targetBlock?.id,
      keyResultId: targetBlock?.key_result_id,
      eventType: "bible_read",
      deltaValue: count,
      metadata: { date: selectedDate },
    });

    await refreshOutboxCount();
  };

  const handleSavePrayerMinutes = async (minutes: number) => {
    const targetBlock = occurrences.find((o) => o.task_category === "spiritual_prayer");
    const hours = Math.round((minutes / 60) * 100) / 100;
    const isDone = minutes >= 60;

    if (targetBlock) {
      const updated = occurrences.map((o) =>
        o.id === targetBlock.id
          ? {
              ...o,
              actual_value: hours,
              status: isDone ? ("done" as const) : ("in_progress" as const),
            }
          : o
      );
      setOccurrences(updated);

      if (goalsDb) {
        await goalsDb.occurrences.update(targetBlock.id, {
          actual_value: hours,
          status: isDone ? "done" : "in_progress",
        });
      }
    }

    await queueProgressEvent({
      userId,
      occurrenceId: targetBlock?.id,
      keyResultId: targetBlock?.key_result_id,
      eventType: "prayer_recorded",
      deltaValue: hours,
      metadata: { minutes, date: selectedDate },
    });

    await refreshOutboxCount();
  };

  const handleLogIncome = async (amount: number) => {
    setIncomeToday((prev) => prev + amount);

    await queueProgressEvent({
      userId,
      eventType: "income_received",
      deltaValue: amount,
      metadata: { amount, currency: "USD", date: selectedDate },
    });

    await refreshOutboxCount();
  };

  const handleDismissAlert = async (alertId: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
    try {
      await fetch("/api/goals/carryovers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId }),
      });
    } catch (e) {
      console.warn("Failed to dismiss alert:", e);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Live Clock & Date Switcher */}
      <HeaderClock
        currentDate={selectedDate}
        onDateChange={setSelectedDate}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
      />

      {/* 1b. Active Carry-Overs & Risk Rule Alerts */}
      <CarryoverBanner
        carryovers={carryovers}
        alerts={alerts}
        onDismissAlert={handleDismissAlert}
      />

      {/* 2. Hero Progress Rings */}
      <ProgressRings
        dayCompletedCount={dayCompletedCount}
        dayTotalCount={dayTotalCount}
        weekPercent={dayPercentPacing(occurrences)}
        monthPercent={15}
        quarterPercent={10}
      />

      {/* 3. Big Metric Counters */}
      <MetricCounters
        prospectsActual={prospectsActual}
        prospectsTarget={prospectsTarget}
        bibleActual={bibleActual}
        bibleTarget={bibleTarget}
        prayerActualMinutes={prayerActualMinutes}
        incomeToday={incomeToday}
        incomeTargetToday={67} // $2,000 / 30 = $67 in Jan
        dayScore={dayScore}
        onIncrementProspect={handleIncrementProspect}
        onIncrementBible={handleIncrementBible}
        onSavePrayerMinutes={handleSavePrayerMinutes}
        onLogIncome={handleLogIncome}
      />

      {/* 4. Active/Next Timeblock Highlight Banner */}
      <CurrentTaskBanner
        occurrences={occurrences}
        onStartTask={handleStartTask}
        onCompleteTask={handleCompleteTask}
        onSnoozeTask={handleSnoozeTask}
        onSkipTask={(task) => setSkipModalTask(task)}
      />

      {/* 5. Full Vertical Timetable List */}
      {loading && occurrences.length === 0 ? (
        <div className="flex items-center justify-center p-12 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span>Generating timetable for {selectedDate}...</span>
        </div>
      ) : (
        <TimelineList
          occurrences={occurrences}
          onStartTask={handleStartTask}
          onCompleteTask={handleCompleteTask}
          onSnoozeTask={handleSnoozeTask}
          onSkipTask={(task) => setSkipModalTask(task)}
        />
      )}

      {/* Mandatory Skip Reason Modal */}
      <SkipReasonModal
        isOpen={!!skipModalTask}
        taskTitle={skipModalTask?.title || ""}
        onClose={() => setSkipModalTask(null)}
        onConfirm={handleSkipConfirm}
      />
    </div>
  );
}

function useMonthFromDate(dateStr: string): number {
  return useMemo(() => {
    try {
      return getMonthFromDate(dateStr);
    } catch {
      return 1;
    }
  }, [dateStr]);
}

function dayPercentPacing(occurrences: LocalOccurrence[]): number {
  if (!occurrences || occurrences.length === 0) return 0;
  const done = occurrences.filter((o) => o.status === "done").length;
  return Math.round((done / occurrences.length) * 100);
}
