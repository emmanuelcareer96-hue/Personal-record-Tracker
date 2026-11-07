"use client";

import * as React from "react";
import { Plus, Archive, RotateCcw, Edit2, Loader2, Tag } from "lucide-react";
import { Category, RecordType } from "@/types/records";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

const COLOR_SWATCHES = [
  "#3b82f6", // Blue
  "#10b981", // Green
  "#f59e0b", // Amber
  "#ef4444", // Red
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#06b6d4", // Cyan
  "#64748b", // Slate
];

const RECORD_TYPES: RecordType[] = ["task", "habit", "time", "money", "journal"];

export function CategoryManager() {
  const { addToast } = useToast();
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [selectedType, setSelectedType] = React.useState<RecordType | "all">("all");
  const [showArchived, setShowArchived] = React.useState(false);

  // New Category Form State
  const [isCreating, setIsCreating] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newType, setNewType] = React.useState<RecordType>("task");
  const [newColor, setNewColor] = React.useState(COLOR_SWATCHES[0]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Edit Category Form State
  const [editingCategory, setEditingCategory] = React.useState<Category | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editColor, setEditColor] = React.useState(COLOR_SWATCHES[0]);

  const fetchCategories = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/categories");
      if (!res.ok) throw new Error("Failed to load categories");
      const data = await res.json();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err: any) {
      addToast({ type: "error", title: "Error", message: err.message });
    } finally {
      setIsLoading(false);
    }
  }, [addToast]);

  React.useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          type: newType,
          color: newColor,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create category");
      }

      addToast({ type: "success", title: "Category created" });
      setNewName("");
      setIsCreating(false);
      fetchCategories();
    } catch (err: any) {
      addToast({ type: "error", title: "Could not create", message: err.message });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCategory || !editName.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/categories/${editingCategory.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          color: editColor,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to update category");
      }

      addToast({ type: "success", title: "Category updated" });
      setEditingCategory(null);
      fetchCategories();
    } catch (err: any) {
      addToast({ type: "error", title: "Could not update", message: err.message });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleArchive(cat: Category) {
    const nextArchived = !cat.is_archived;
    try {
      const res = await fetch(`/api/categories/${cat.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_archived: nextArchived }),
      });

      if (!res.ok) throw new Error("Failed to change category archive status");

      addToast({
        type: "success",
        title: nextArchived ? "Category archived" : "Category restored",
      });
      fetchCategories();
    } catch (err: any) {
      addToast({ type: "error", title: "Error", message: err.message });
    }
  }

  const filteredCategories = categories.filter((c) => {
    if (selectedType !== "all" && c.type !== selectedType) return false;
    if (!showArchived && c.is_archived) return false;
    if (showArchived && !c.is_archived) return false;
    return true;
  });

  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-sm text-left space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
            <Tag className="h-4 w-4" />
            Configurable Categories
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Create, rename, color-code, and archive categories without code changes.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setIsCreating(true);
            setEditingCategory(null);
          }}
          className="h-8 gap-1.5 text-xs self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Category
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setSelectedType("all")}
            className={twMerge(
              clsx(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                selectedType === "all"
                  ? "bg-foreground text-background font-semibold"
                  : "bg-muted/40 text-muted-foreground hover:bg-muted"
              )
            )}
          >
            All Types
          </button>
          {RECORD_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedType(t)}
              className={twMerge(
                clsx(
                  "rounded px-2.5 py-1 text-xs font-medium uppercase tracking-wider transition-colors",
                  selectedType === t
                    ? "bg-foreground text-background font-semibold"
                    : "bg-muted/40 text-muted-foreground hover:bg-muted"
                )
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowArchived(!showArchived)}
          className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
        >
          {showArchived ? "Show Active Categories" : "Show Archived"}
        </button>
      </div>

      {/* New Category Form */}
      {isCreating && (
        <form
          onSubmit={handleCreate}
          className="rounded-lg border border-border bg-muted/20 p-4 space-y-4 animate-in fade-in duration-150"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              New Category
            </h4>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Category Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Deep Work, Health, Software"
              required
              autoFocus
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-foreground">
                Record Type
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as RecordType)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {RECORD_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">
              Color Accent
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_SWATCHES.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setNewColor(color)}
                  className={twMerge(
                    clsx(
                      "h-7 w-7 rounded-full border transition-transform",
                      newColor === color
                        ? "ring-2 ring-foreground scale-110 border-white"
                        : "border-transparent opacity-80 hover:opacity-100"
                    )
                  )}
                  style={{ backgroundColor: color }}
                  aria-label={`Select color ${color}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreating(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              Save Category
            </Button>
          </div>
        </form>
      )}

      {/* Edit Category Form */}
      {editingCategory && (
        <form
          onSubmit={handleUpdate}
          className="rounded-lg border border-border bg-muted/20 p-4 space-y-4 animate-in fade-in duration-150"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Edit Category: {editingCategory.name}
            </h4>
            <button
              type="button"
              onClick={() => setEditingCategory(null)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </div>

          <Input
            label="Category Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
            autoFocus
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">
              Color Accent
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_SWATCHES.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setEditColor(color)}
                  className={twMerge(
                    clsx(
                      "h-7 w-7 rounded-full border transition-transform",
                      editColor === color
                        ? "ring-2 ring-foreground scale-110 border-white"
                        : "border-transparent opacity-80 hover:opacity-100"
                    )
                  )}
                  style={{ backgroundColor: color }}
                  aria-label={`Select color ${color}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingCategory(null)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              Update Category
            </Button>
          </div>
        </form>
      )}

      {/* Category List */}
      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : filteredCategories.length === 0 ? (
        <p className="text-xs text-muted-foreground italic py-6 text-center">
          No categories found for this filter.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {filteredCategories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between rounded-md border border-border bg-background p-2.5 text-xs shadow-sm hover:border-foreground/30 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="font-medium text-foreground truncate">
                  {cat.name}
                </span>
                <span className="text-[10px] text-muted-foreground uppercase font-mono">
                  {cat.type}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(cat);
                    setEditName(cat.name);
                    setEditColor(cat.color);
                    setIsCreating(false);
                  }}
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Edit category"
                >
                  <Edit2 className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleArchive(cat)}
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={cat.is_archived ? "Restore category" : "Archive category"}
                >
                  {cat.is_archived ? (
                    <RotateCcw className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Archive className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
