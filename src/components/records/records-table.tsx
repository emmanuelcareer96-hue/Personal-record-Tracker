"use client";

import * as React from "react";
import { Search, Loader2, Edit2, Trash2, Check, Clock, DollarSign, BookOpen, Flame } from "lucide-react";
import { EnrichedRecord, RecordType, Category } from "@/types/records";
import { Badge } from "@/components/ui/badge";
import { EditRecordModal } from "@/components/daily/edit-record-modal";
import { useToast } from "@/components/ui/toast";
import { format, parseISO } from "date-fns";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function RecordsTable() {
  const { addToast } = useToast();
  const [records, setRecords] = React.useState<EnrichedRecord[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<RecordType | "all">("all");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");

  // Edit Modal State
  const [editingRecord, setEditingRecord] = React.useState<EnrichedRecord | null>(null);

  const fetchRecords = React.useCallback(async () => {
    setIsLoading(true);
    try {
      // Query all historical records and categories concurrently
      const [res, catRes] = await Promise.all([
        fetch("/api/records?all=true&limit=200"),
        fetch("/api/categories"),
      ]);

      if (catRes.ok) {
        const catData = await catRes.json();
        if (Array.isArray(catData)) setCategories(catData);
      }

      if (res.ok) {
        const data = await res.json();
        setRecords(data.records || []);
      }
    } catch (err: any) {
      addToast({ type: "error", title: "Error", message: err.message });
    } finally {
      setIsLoading(false);
    }
  }, [addToast]);

  React.useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  async function handleDelete(recordId: string) {
    if (!confirm("Are you sure you want to delete this record?")) return;

    try {
      const res = await fetch(`/api/records/${recordId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      addToast({ type: "success", title: "Record deleted" });
      setRecords((prev) => prev.filter((r) => r.id !== recordId));
    } catch (err: any) {
      addToast({ type: "error", title: "Error", message: err.message });
    }
  }

  async function handleToggleStatus(record: EnrichedRecord) {
    const nextStatus = record.status === "done" ? "todo" : "done";
    setRecords((prev) =>
      prev.map((r) => (r.id === record.id ? { ...r, status: nextStatus } : r))
    );

    try {
      await fetch(`/api/records/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch {
      fetchRecords();
    }
  }

  const filtered = records.filter((r) => {
    if (typeFilter !== "all" && r.type !== typeFilter) return false;
    if (categoryFilter !== "all" && r.category_id !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = r.title.toLowerCase().includes(q);
      const matchCat = r.category?.name.toLowerCase().includes(q);
      if (!matchTitle && !matchCat) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4 text-left">
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search records by title or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="h-10 rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">All Types</option>
            <option value="task">Tasks</option>
            <option value="habit">Habits</option>
            <option value="time">Focus Time</option>
            <option value="money">Money</option>
            <option value="journal">Journal</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Records Table Card */}
      <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span className="text-xs">Loading records...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-xs text-muted-foreground italic">
            No matching records found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/30 text-muted-foreground uppercase font-semibold text-[10px]">
                <tr>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status / Value</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((record) => {
                  let dateFormatted = "";
                  try {
                    dateFormatted = format(parseISO(record.occurred_at), "MMM d, h:mm a");
                  } catch {
                    dateFormatted = record.occurred_at;
                  }

                  const isDone = record.status === "done";
                  const payload = (record.payload as Record<string, any>) || {};

                  return (
                    <tr key={record.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium capitalize text-foreground whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {record.type === "task" ? (
                            <button
                              onClick={() => handleToggleStatus(record)}
                              className={twMerge(
                                clsx(
                                  "h-4 w-4 rounded border flex items-center justify-center transition-colors",
                                  isDone ? "bg-emerald-600 text-white border-emerald-600" : "border-input"
                                )
                              )}
                            >
                              {isDone && <Check className="h-3 w-3 stroke-[3]" />}
                            </button>
                          ) : record.type === "time" ? (
                            <Clock className="h-3.5 w-3.5 text-blue-500" />
                          ) : record.type === "money" ? (
                            <DollarSign className="h-3.5 w-3.5 text-emerald-500" />
                          ) : record.type === "habit" ? (
                            <Flame className="h-3.5 w-3.5 text-amber-500" />
                          ) : (
                            <BookOpen className="h-3.5 w-3.5 text-purple-500" />
                          )}
                          <span className="uppercase text-[10px] text-muted-foreground font-mono">
                            {record.type}
                          </span>
                        </span>
                      </td>

                      <td className="px-4 py-3 font-medium text-foreground max-w-xs truncate">
                        <span className={clsx(isDone && "line-through text-muted-foreground")}>
                          {record.title}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        {record.category ? (
                          <Badge colorHex={record.category.color}>
                            {record.category.name}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground italic text-[11px]">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        {record.type === "time" && (
                          <span className="font-semibold text-foreground">
                            {record.numeric_value} mins
                          </span>
                        )}
                        {record.type === "money" && (
                          <span
                            className={twMerge(
                              clsx(
                                "font-semibold",
                                payload.transaction_type === "income"
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-destructive"
                              )
                            )}
                          >
                            {payload.transaction_type === "income" ? "+" : "-"}$
                            {Number(record.numeric_value || 0).toFixed(2)}
                          </span>
                        )}
                        {record.type === "task" && (
                          <span
                            className={twMerge(
                              clsx(
                                "rounded px-1.5 py-0.5 text-[10px] uppercase font-bold",
                                isDone
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "bg-muted text-muted-foreground"
                              )
                            )}
                          >
                            {record.status || "todo"}
                          </span>
                        )}
                        {record.type === "journal" && payload.mood && (
                          <span className="text-xs">Mood: {payload.mood}/5</span>
                        )}
                        {record.type === "habit" && (
                          <span className="text-xs">Done</span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {dateFormatted}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setEditingRecord(record)}
                            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            aria-label="Edit record"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(record.id)}
                            className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            aria-label="Delete record"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <EditRecordModal
        record={editingRecord}
        isOpen={!!editingRecord}
        onClose={() => setEditingRecord(null)}
        onUpdated={fetchRecords}
      />
    </div>
  );
}
