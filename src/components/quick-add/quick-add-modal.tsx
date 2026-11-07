"use client";

import * as React from "react";
import {
  X,
  CheckSquare,
  Flame,
  Clock,
  DollarSign,
  BookOpen,
  Smile,
  Meh,
  Frown,
  Loader2,
} from "lucide-react";
import { RecordType, Category } from "@/types/records";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRecordCreated?: () => void;
  selectedDate?: string;
}

const TABS: { type: RecordType; label: string; icon: React.ElementType }[] = [
  { type: "task", label: "Task", icon: CheckSquare },
  { type: "habit", label: "Habit", icon: Flame },
  { type: "time", label: "Time Log", icon: Clock },
  { type: "money", label: "Money", icon: DollarSign },
  { type: "journal", label: "Journal", icon: BookOpen },
];

export function QuickAddModal({
  isOpen,
  onClose,
  onRecordCreated,
  selectedDate,
}: QuickAddModalProps) {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = React.useState<RecordType>("task");
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Form State
  const [title, setTitle] = React.useState("");
  const [categoryId, setCategoryId] = React.useState<string>("");
  const [priority, setPriority] = React.useState<"low" | "medium" | "high">("medium");
  const [durationMinutes, setDurationMinutes] = React.useState<number>(30);
  const [transactionType, setTransactionType] = React.useState<"expense" | "income">("expense");
  const [amount, setAmount] = React.useState<string>("");
  const [moneyNote, setMoneyNote] = React.useState("");
  const [journalMood, setJournalMood] = React.useState<1 | 2 | 3 | 4 | 5 | null>(4);
  const [journalBody, setJournalBody] = React.useState("");

  const DRAFT_KEY = "personal_records_quick_add_draft";

  // Restore draft on open
  React.useEffect(() => {
    if (!isOpen) return;
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        if (d.activeTab) setActiveTab(d.activeTab);
        if (d.title) setTitle(d.title);
        if (d.categoryId) setCategoryId(d.categoryId);
        if (d.priority) setPriority(d.priority);
        if (d.durationMinutes) setDurationMinutes(d.durationMinutes);
        if (d.transactionType) setTransactionType(d.transactionType);
        if (d.amount) setAmount(d.amount);
        if (d.moneyNote) setMoneyNote(d.moneyNote);
        if (d.journalMood) setJournalMood(d.journalMood);
        if (d.journalBody) setJournalBody(d.journalBody);
      }
    } catch {
      // Ignore storage errors
    }
  }, [isOpen]);

  // Save draft on edit
  React.useEffect(() => {
    if (!isOpen) return;
    try {
      if (title || amount || moneyNote || journalBody) {
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            activeTab,
            title,
            categoryId,
            priority,
            durationMinutes,
            transactionType,
            amount,
            moneyNote,
            journalMood,
            journalBody,
          })
        );
      }
    } catch {
      // Ignore
    }
  }, [
    isOpen,
    activeTab,
    title,
    categoryId,
    priority,
    durationMinutes,
    transactionType,
    amount,
    moneyNote,
    journalMood,
    journalBody,
  ]);

  // Fetch categories when tab changes
  React.useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsLoadingCategories(true);

    fetch(`/api/categories?type=${activeTab}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted) {
          setCategories(Array.isArray(data) ? data : []);
          setCategoryId("");
          setIsLoadingCategories(false);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch categories:", err);
        if (isMounted) setIsLoadingCategories(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeTab, isOpen]);

  // Handle ESC key to close
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      addToast({ type: "error", title: "Title is required" });
      return;
    }

    setIsSubmitting(true);

    let numericValue: number | null = null;
    let unit: string | null = null;
    let status: "todo" | "doing" | "done" | null = null;
    let payload: Record<string, any> = {};

    if (activeTab === "task") {
      status = "todo";
      payload = { priority, due_date: null };
    } else if (activeTab === "habit") {
      status = "done";
      numericValue = 1;
      unit = "times";
      payload = { target_daily: 1, target_weekly: 7, habit_type: "boolean" };
    } else if (activeTab === "time") {
      numericValue = Number(durationMinutes) || 30;
      unit = "minutes";
      payload = {
        activity: title.trim(),
        duration_minutes: numericValue,
      };
    } else if (activeTab === "money") {
      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount < 0) {
        addToast({ type: "error", title: "Please enter a valid positive amount" });
        setIsSubmitting(false);
        return;
      }
      numericValue = parsedAmount;
      unit = "USD";
      payload = {
        transaction_type: transactionType,
        note: moneyNote.trim() || undefined,
      };
    } else if (activeTab === "journal") {
      payload = {
        mood: journalMood,
        body: journalBody.trim() || undefined,
      };
    }

    // Determine timestamp
    let occurredAt = new Date().toISOString();
    if (selectedDate) {
      const currentTime = new Date().toTimeString().split(" ")[0]; // HH:MM:SS
      occurredAt = `${selectedDate}T${currentTime}Z`;
    }

    try {
      const res = await fetch("/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeTab,
          title: title.trim(),
          category_id: categoryId || null,
          occurred_at: occurredAt,
          numeric_value: numericValue,
          unit,
          status,
          payload,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to create record");
      }

      addToast({
        type: "success",
        title: "Record logged",
        message: `Logged ${activeTab}: "${title.trim()}"`,
      });

      // Reset form and remove draft
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore
      }
      setTitle("");
      setAmount("");
      setMoneyNote("");
      setJournalBody("");
      onClose();

      if (onRecordCreated) {
        onRecordCreated();
      }
    } catch (err: any) {
      addToast({
        type: "error",
        title: "Could not save record",
        message: err.message || "Network error. Your typed input is preserved.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150"
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-card shadow-2xl text-card-foreground overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5 bg-muted/30">
          <div className="flex items-center gap-2">
            <h2 id="quick-add-title" className="text-sm font-semibold tracking-tight text-foreground">
              Quick Add Record
            </h2>
            <span className="text-[11px] text-muted-foreground">
              (&lt; 5s entry)
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="grid grid-cols-5 border-b border-border bg-muted/10 p-1 gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.type;
            return (
              <button
                key={tab.type}
                type="button"
                onClick={() => setActiveTab(tab.type)}
                className={twMerge(
                  clsx(
                    "flex flex-col sm:flex-row items-center justify-center gap-1.5 rounded-md py-2 px-1 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-background text-foreground shadow-sm font-semibold"
                      : "text-muted-foreground hover:bg-background/50 hover:text-foreground"
                  )
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Title / Description */}
          <Input
            label={
              activeTab === "task"
                ? "Task Title"
                : activeTab === "habit"
                ? "Habit Name"
                : activeTab === "time"
                ? "Activity Name"
                : activeTab === "money"
                ? "Transaction Title"
                : "Journal Subject"
            }
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              activeTab === "task"
                ? "e.g. Finish quarterly project review"
                : activeTab === "habit"
                ? "e.g. Read 20 pages"
                : activeTab === "time"
                ? "e.g. Architecture design & specs"
                : activeTab === "money"
                ? "e.g. Organic Groceries"
                : "e.g. Evening reflection"
            }
            required
            autoFocus
          />

          {/* Dynamic Tab-Specific Controls */}
          {activeTab === "task" && (
            <div className="grid grid-cols-2 gap-3 text-left">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={isLoadingCategories}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">(None / General)</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {activeTab === "habit" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Category</span>
              </div>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={isLoadingCategories}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">(None / General)</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeTab === "time" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Duration (Minutes)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="flex h-10 w-28 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[15, 30, 45, 60, 90, 120].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setDurationMinutes(mins)}
                        className={twMerge(
                          clsx(
                            "rounded border border-border px-2 py-1 text-xs transition-colors",
                            durationMinutes === mins
                              ? "bg-foreground text-background font-medium"
                              : "bg-muted/40 hover:bg-muted text-muted-foreground"
                          )
                        )}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={isLoadingCategories}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">(None / General)</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {activeTab === "money" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-foreground">
                    Type
                  </label>
                  <div className="flex rounded-md border border-input p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => setTransactionType("expense")}
                      className={twMerge(
                        clsx(
                          "flex-1 rounded py-1.5 text-xs font-medium transition-colors",
                          transactionType === "expense"
                            ? "bg-destructive text-destructive-foreground font-semibold"
                            : "text-muted-foreground hover:text-foreground"
                        )
                      )}
                    >
                      Expense
                    </button>
                    <button
                      type="button"
                      onClick={() => setTransactionType("income")}
                      className={twMerge(
                        clsx(
                          "flex-1 rounded py-1.5 text-xs font-medium transition-colors",
                          transactionType === "income"
                            ? "bg-emerald-600 text-white font-semibold"
                            : "text-muted-foreground hover:text-foreground"
                        )
                      )}
                    >
                      Income
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-foreground">
                    Amount ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={isLoadingCategories}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">(None / General)</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Optional Note"
                value={moneyNote}
                onChange={(e) => setMoneyNote(e.target.value)}
                placeholder="e.g. Team lunch"
              />
            </div>
          )}

          {activeTab === "journal" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Mood Rating (1-5)
                </label>
                <div className="flex gap-2">
                  {[
                    { val: 1, label: "1 Rough", icon: Frown },
                    { val: 2, label: "2 Low", icon: Frown },
                    { val: 3, label: "3 Neutral", icon: Meh },
                    { val: 4, label: "4 Good", icon: Smile },
                    { val: 5, label: "5 Great", icon: Smile },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.val}
                        type="button"
                        onClick={() => setJournalMood(m.val as any)}
                        className={twMerge(
                          clsx(
                            "flex-1 flex flex-col items-center gap-1 py-2 px-1 rounded-md border text-xs font-medium transition-all",
                            journalMood === m.val
                              ? "border-foreground bg-foreground text-background font-semibold scale-105"
                              : "border-border bg-background hover:bg-muted text-muted-foreground"
                          )
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        <span className="text-[10px]">{m.label.split(" ")[1]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Reflection / Notes
                </label>
                <textarea
                  rows={3}
                  value={journalBody}
                  onChange={(e) => setJournalBody(e.target.value)}
                  placeholder="What went well today? What did you accomplish?"
                  className="w-full rounded-md border border-input bg-background p-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                />
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              Save Record
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
