"use client";

import * as React from "react";
import { X } from "lucide-react";
import { EnrichedRecord, Category } from "@/types/records";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

interface EditRecordModalProps {
  record: EnrichedRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export function EditRecordModal({
  record,
  isOpen,
  onClose,
  onUpdated,
}: EditRecordModalProps) {
  const { addToast } = useToast();
  const [title, setTitle] = React.useState("");
  const [numericValue, setNumericValue] = React.useState<string>("");
  const [status, setStatus] = React.useState<"todo" | "doing" | "done">("todo");
  const [categoryId, setCategoryId] = React.useState<string>("");
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (record) {
      setTitle(record.title || "");
      setNumericValue(record.numeric_value !== null ? String(record.numeric_value) : "");
      setStatus(record.status || "todo");
      setCategoryId(record.category_id || "");

      fetch(`/api/categories?type=${record.type}`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setCategories(data);
        })
        .catch(console.error);
    }
  }, [record]);

  if (!isOpen || !record) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      addToast({ type: "error", title: "Title is required" });
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/records/${record!.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          category_id: categoryId || null,
          status,
          numeric_value: numericValue !== "" ? parseFloat(numericValue) : null,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to update record");
      }

      addToast({ type: "success", title: "Record updated" });
      onUpdated();
      onClose();
    } catch (err: any) {
      addToast({
        type: "error",
        title: "Update failed",
        message: err.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150"
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card shadow-2xl text-card-foreground overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5 bg-muted/30">
          <h3 className="text-sm font-semibold tracking-tight text-foreground">
            Edit {record.type.toUpperCase()} Record
          </h3>
          <button
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-left">
          <Input
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-foreground">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">(None)</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {(record.type === "task" || record.type === "habit") && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="todo">To Do</option>
                  <option value="doing">Doing</option>
                  <option value="done">Completed</option>
                </select>
              </div>
            )}

            {(record.type === "time" || record.type === "money") && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-foreground">
                  {record.type === "time" ? "Duration (Minutes)" : "Amount ($)"}
                </label>
                <input
                  type="number"
                  step={record.type === "money" ? "0.01" : "1"}
                  min="0"
                  value={numericValue}
                  onChange={(e) => setNumericValue(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            )}
          </div>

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
              Save Changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
