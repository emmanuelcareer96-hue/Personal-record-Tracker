"use client";

import * as React from "react";
import { Plus, Loader2, Sparkles } from "lucide-react";
import { EnrichedRecord, DayMetrics } from "@/types/records";
import { DateNavigator } from "./date-navigator";
import { DaySummaryBanner } from "./day-summary-banner";
import { RecordCard } from "./record-card";
import { EditRecordModal } from "./edit-record-modal";
import { QuickAddModal } from "@/components/quick-add/quick-add-modal";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { getTodayDateInTimezone } from "@/lib/utils/dates";

interface DailyViewProps {
  initialDate?: string;
  userTimezone?: string;
  currency?: string;
  upgradedBanner?: boolean;
}

const emptyMetrics: DayMetrics = {
  tasks: { total: 0, completed: 0, doing: 0, todo: 0, completion_rate: 0, by_priority: { high: 0, medium: 0, low: 0 } },
  habits: { total_logged: 0, completed_count: 0 },
  time: { total_minutes: 0, total_hours: 0, by_category: {} },
  money: { income: 0, expense: 0, net: 0, by_category: {} },
  journal: { count: 0, average_mood: null },
};

export function DailyView({
  initialDate,
  userTimezone = "UTC",
  currency = "$",
  upgradedBanner = false,
}: DailyViewProps) {
  const { addToast } = useToast();
  const todayDate = React.useMemo(() => getTodayDateInTimezone(userTimezone), [userTimezone]);
  const [selectedDate, setSelectedDate] = React.useState<string>(initialDate || todayDate);

  const [records, setRecords] = React.useState<EnrichedRecord[]>([]);
  const [metrics, setMetrics] = React.useState<DayMetrics>(emptyMetrics);
  const [isLoading, setIsLoading] = React.useState(true);
  const cacheRef = React.useRef<Map<string, { records: EnrichedRecord[]; metrics: DayMetrics }>>(new Map());

  // Modals state
  const [isQuickAddOpen, setIsQuickAddOpen] = React.useState(false);
  const [editingRecord, setEditingRecord] = React.useState<EnrichedRecord | null>(null);

  const fetchDayData = React.useCallback(
    async (dateStr: string, forceFresh = false) => {
      const cached = cacheRef.current.get(dateStr);
      if (cached && !forceFresh) {
        setRecords(cached.records);
        setMetrics(cached.metrics);
        setIsLoading(false);
      } else {
        setIsLoading(true);
      }

      try {
        const res = await fetch(`/api/records?date=${dateStr}`);
        if (!res.ok) {
          throw new Error("Failed to load records for date");
        }
        const data = await res.json();
        const freshRecords = data.records || [];
        const freshMetrics = data.metrics || emptyMetrics;
        cacheRef.current.set(dateStr, { records: freshRecords, metrics: freshMetrics });
        setRecords(freshRecords);
        setMetrics(freshMetrics);
      } catch (err: any) {
        console.error(err);
        addToast({
          type: "error",
          title: "Failed to load records",
          message: err.message,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [addToast]
  );

  React.useEffect(() => {
    fetchDayData(selectedDate);
  }, [selectedDate, fetchDayData]);

  // Listen to global recordCreated events
  React.useEffect(() => {
    function handleRecordCreated() {
      cacheRef.current.delete(selectedDate);
      fetchDayData(selectedDate, true);
    }
    window.addEventListener("recordCreated", handleRecordCreated);
    return () => window.removeEventListener("recordCreated", handleRecordCreated);
  }, [selectedDate, fetchDayData]);

  // Optimistic Status Toggle for Tasks/Habits
  async function handleStatusToggle(record: EnrichedRecord) {
    const newStatus = record.status === "done" ? "todo" : "done";

    // Optimistically update UI
    setRecords((prev) =>
      prev.map((r) => (r.id === record.id ? { ...r, status: newStatus } : r))
    );

    try {
      const res = await fetch(`/api/records/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        throw new Error("Failed to toggle status");
      }

      cacheRef.current.delete(selectedDate);
      fetchDayData(selectedDate, true);
    } catch (err: any) {
      // Revert on failure
      cacheRef.current.delete(selectedDate);
      fetchDayData(selectedDate, true);
      addToast({
        type: "error",
        title: "Could not update status",
        message: err.message,
      });
    }
  }

  // Soft Delete Record
  async function handleDeleteRecord(recordId: string) {
    if (!confirm("Are you sure you want to delete this record?")) {
      return;
    }

    try {
      const res = await fetch(`/api/records/${recordId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to delete record");
      }

      addToast({ type: "success", title: "Record deleted" });
      cacheRef.current.delete(selectedDate);
      fetchDayData(selectedDate, true);
    } catch (err: any) {
      addToast({
        type: "error",
        title: "Delete failed",
        message: err.message,
      });
    }
  }

  return (
    <div className="space-y-6">
      {upgradedBanner && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-400 flex items-center justify-between animate-in fade-in-50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-sm text-foreground">🎉 Welcome to Pro! Your subscription is active</p>
              <p className="text-xs text-muted-foreground">Thank you for subscribing! Your account now has full access to all unlimited features.</p>
            </div>
          </div>
        </div>
      )}

      {/* 1. Date Navigator */}
      <DateNavigator
        currentDate={selectedDate}
        todayDate={todayDate}
        onDateChange={setSelectedDate}
      />

      {/* 2. Summary Banner */}
      <DaySummaryBanner metrics={metrics} currency={currency} />

      {/* 3. Section Controls & Quick Add Action */}
      <div className="flex items-center justify-between pt-2">
        <h3 className="text-sm font-semibold tracking-tight text-foreground">
          Logged Items ({records.length})
        </h3>
        <Button
          size="sm"
          onClick={() => setIsQuickAddOpen(true)}
          className="h-8 gap-1.5 text-xs shadow-sm"
        >
          <Plus className="h-3.5 w-3.5" />
          Quick Add Record
        </Button>
      </div>

      {/* 4. Records List or Empty State */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <p className="text-xs">Loading records...</p>
        </div>
      ) : records.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card/40 p-12 text-center space-y-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-foreground">
              No records logged for this day
            </h4>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Capture your tasks, habits, focus time, finances, or a daily journal entry in under 5 seconds.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => setIsQuickAddOpen(true)}
            className="mt-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Add First Record
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {records.map((record) => (
            <RecordCard
              key={record.id}
              record={record}
              currency={currency}
              onStatusToggle={handleStatusToggle}
              onEdit={(r) => setEditingRecord(r)}
              onDelete={handleDeleteRecord}
            />
          ))}
        </div>
      )}

      {/* Quick Add Modal */}
      <QuickAddModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        selectedDate={selectedDate}
        onRecordCreated={() => fetchDayData(selectedDate)}
      />

      {/* Edit Record Modal */}
      <EditRecordModal
        record={editingRecord}
        isOpen={!!editingRecord}
        onClose={() => setEditingRecord(null)}
        onUpdated={() => fetchDayData(selectedDate)}
      />
    </div>
  );
}
