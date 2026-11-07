"use client";

import * as React from "react";
import {
  Repeat,
  Plus,
  Play,
  Trash2,
  Loader2,
  Clock,
  DollarSign,
  Flame,
  BookOpen,
  ListTodo,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { Category, RecurringRule } from "@/types/records";
import { format, parseISO } from "date-fns";

export function RecurringRulesManager() {
  const { addToast } = useToast();
  const [rules, setRules] = React.useState<RecurringRule[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [isCreating, setIsCreating] = React.useState(false);

  // Form State
  const [formFrequency, setFormFrequency] = React.useState<"daily" | "weekly" | "monthly">("daily");
  const [formType, setFormType] = React.useState<"task" | "habit" | "time" | "money" | "journal">("habit");
  const [formTitle, setFormTitle] = React.useState("");
  const [formCategoryId, setFormCategoryId] = React.useState("");
  const [formValue, setFormValue] = React.useState("");
  const [formFirstDue, setFormFirstDue] = React.useState(new Date().toISOString().substring(0, 10));
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fetchData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [rulesRes, catsRes] = await Promise.all([
        fetch("/api/recurring"),
        fetch("/api/categories"),
      ]);

      if (rulesRes.ok) {
        const rulesData = await rulesRes.json();
        setRules(rulesData || []);
      }
      if (catsRes.ok) {
        const catsData = await catsRes.json();
        setCategories(catsData || []);
      }
    } catch (err: any) {
      addToast({ type: "error", title: "Error", message: err.message });
    } finally {
      setIsLoading(false);
    }
  }, [addToast]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleCreateRule(e: React.FormEvent) {
    e.preventDefault();
    if (!formTitle.trim()) {
      addToast({ type: "error", title: "Validation Error", message: "Title is required" });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Record<string, any> = {};
      if (formType === "money") {
        payload.transaction_type = "expense";
      }

      const body = {
        frequency: formFrequency,
        next_due_at: new Date(`${formFirstDue}T08:00:00Z`).toISOString(),
        is_active: true,
        record_template: {
          type: formType,
          title: formTitle.trim(),
          category_id: formCategoryId || null,
          numeric_value: formValue ? Number(formValue) : null,
          unit: formType === "time" ? "minutes" : formType === "money" ? "USD" : null,
          status: formType === "task" ? "todo" : null,
          payload,
        },
      };

      const res = await fetch("/api/recurring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create rule");
      }

      const created = await res.json();
      setRules((prev) => [created, ...prev]);
      addToast({ type: "success", title: "Recurring rule created" });

      // Reset form
      setFormTitle("");
      setFormValue("");
      setIsCreating(false);
    } catch (err: any) {
      addToast({ type: "error", title: "Creation Failed", message: err.message });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleActive(rule: RecurringRule) {
    const nextActive = !rule.is_active;
    setRules((prev) =>
      prev.map((r) => (r.id === rule.id ? { ...r, is_active: nextActive } : r))
    );

    try {
      const res = await fetch(`/api/recurring/${rule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: nextActive }),
      });

      if (!res.ok) throw new Error("Update failed");
      addToast({
        type: "success",
        title: nextActive ? "Rule activated" : "Rule paused",
      });
    } catch (err: any) {
      addToast({ type: "error", title: "Error", message: err.message });
      fetchData();
    }
  }

  async function handleDelete(ruleId: string) {
    if (!confirm("Delete this recurring rule?")) return;

    try {
      const res = await fetch(`/api/recurring/${ruleId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setRules((prev) => prev.filter((r) => r.id !== ruleId));
      addToast({ type: "success", title: "Recurring rule removed" });
    } catch (err: any) {
      addToast({ type: "error", title: "Delete Failed", message: err.message });
    }
  }

  async function handleProcessNow() {
    setIsProcessing(true);
    try {
      const res = await fetch("/api/recurring/process", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Processing failed");

      if (data.createdCount > 0) {
        addToast({
          type: "success",
          title: "Entries instantiated",
          message: `Created ${data.createdCount} new record(s) from due rules.`,
        });
      } else {
        addToast({
          type: "info",
          title: "No rules due",
          message: "All recurring rules are up to date.",
        });
      }
      fetchData();
    } catch (err: any) {
      addToast({ type: "error", title: "Processing Error", message: err.message });
    } finally {
      setIsProcessing(false);
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "task":
        return <ListTodo className="h-4 w-4 text-emerald-500" />;
      case "time":
        return <Clock className="h-4 w-4 text-blue-500" />;
      case "money":
        return <DollarSign className="h-4 w-4 text-emerald-600" />;
      case "habit":
        return <Flame className="h-4 w-4 text-amber-500" />;
      default:
        return <BookOpen className="h-4 w-4 text-purple-500" />;
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Repeat className="h-4 w-4 text-muted-foreground" />
            Recurring Entries
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Automatically generate daily habits, weekly reviews, or recurring monthly expenses.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleProcessNow}
            disabled={isProcessing || isLoading}
            className="text-xs"
          >
            {isProcessing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
            ) : (
              <Play className="h-3.5 w-3.5 mr-1.5 text-emerald-600" />
            )}
            Run Due Rules
          </Button>

          <Button
            size="sm"
            onClick={() => setIsCreating(!isCreating)}
            className="text-xs"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Add Recurring
          </Button>
        </div>
      </div>

      {/* Creation Form */}
      {isCreating && (
        <form
          onSubmit={handleCreateRule}
          className="my-4 p-4 rounded-lg border border-border bg-muted/20 space-y-3"
        >
          <div className="font-semibold text-xs text-foreground uppercase tracking-wider">
            New Recurring Rule
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Frequency
              </label>
              <select
                value={formFrequency}
                onChange={(e) => setFormFrequency(e.target.value as any)}
                className="w-full h-8 text-xs rounded-md border border-input bg-background px-2 text-foreground"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Record Type
              </label>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value as any)}
                className="w-full h-8 text-xs rounded-md border border-input bg-background px-2 text-foreground"
              >
                <option value="habit">Habit</option>
                <option value="task">Task</option>
                <option value="money">Money (Bill/Subscription)</option>
                <option value="time">Focus Time</option>
                <option value="journal">Journal</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Category
              </label>
              <select
                value={formCategoryId}
                onChange={(e) => setFormCategoryId(e.target.value)}
                className="w-full h-8 text-xs rounded-md border border-input bg-background px-2 text-foreground"
              >
                <option value="">None (Uncategorized)</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Title / Template Name
              </label>
              <input
                type="text"
                placeholder="e.g. Read 30 pages, Gym workout, Rent payment"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                required
                className="w-full h-8 text-xs rounded-md border border-input bg-background px-2.5 text-foreground"
              >
              </input>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                {formType === "money" ? "Amount ($)" : formType === "time" ? "Duration (mins)" : "Target Value"}
              </label>
              <input
                type="number"
                step="any"
                placeholder="Optional"
                value={formValue}
                onChange={(e) => setFormValue(e.target.value)}
                className="w-full h-8 text-xs rounded-md border border-input bg-background px-2.5 text-foreground"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-muted-foreground">First due date:</span>
              <input
                type="date"
                value={formFirstDue}
                onChange={(e) => setFormFirstDue(e.target.value)}
                className="h-7 text-xs rounded border border-input bg-background px-2 text-foreground"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsCreating(false)}
                className="text-xs h-7"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="text-xs h-7"
              >
                {isSubmitting && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
                Save Rule
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Rules List */}
      <div className="mt-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground text-xs">
            <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading rules...
          </div>
        ) : rules.length === 0 ? (
          <div className="text-center py-10 text-xs text-muted-foreground italic border border-dashed border-border rounded-lg">
            No recurring rules created yet. Click &quot;Add Recurring&quot; to configure automated entries.
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {rules.map((rule) => {
              const template = (rule.record_template as any) || {};
              let nextDueFormatted = rule.next_due_at;
              try {
                nextDueFormatted = format(parseISO(rule.next_due_at), "MMM d, yyyy");
              } catch {
                // fallback
              }

              return (
                <div
                  key={rule.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 rounded-md p-1.5 bg-muted/60">
                      {getTypeIcon(template.type)}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-foreground flex items-center gap-2">
                        {template.title}
                        <Badge variant="outline" className="text-[10px] uppercase font-mono py-0">
                          {rule.frequency}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-3">
                        <span>Next due: <strong className="text-foreground">{nextDueFormatted}</strong></span>
                        {template.numeric_value && (
                          <span>
                            Value: {template.numeric_value} {template.unit || ""}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => handleToggleActive(rule)}
                      className={`text-xs px-2.5 py-1 rounded-md font-medium transition-colors ${
                        rule.is_active
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      {rule.is_active ? "Active" : "Paused"}
                    </button>

                    <button
                      onClick={() => handleDelete(rule.id)}
                      className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      aria-label="Delete rule"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
