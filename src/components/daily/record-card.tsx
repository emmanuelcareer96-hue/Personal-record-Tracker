"use client";

import * as React from "react";
import {
  CheckSquare,
  Square,
  Clock,
  DollarSign,
  Flame,
  BookOpen,
  Trash2,
  Edit2,
  Check,
} from "lucide-react";
import { EnrichedRecord } from "@/types/records";
import { Badge } from "@/components/ui/badge";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO } from "date-fns";

interface RecordCardProps {
  record: EnrichedRecord;
  currency?: string;
  onStatusToggle?: (record: EnrichedRecord) => void;
  onEdit?: (record: EnrichedRecord) => void;
  onDelete?: (recordId: string) => void;
}

export function RecordCard({
  record,
  currency = "$",
  onStatusToggle,
  onEdit,
  onDelete,
}: RecordCardProps) {
  const isDone = record.status === "done";

  let timeString = "";
  try {
    timeString = format(parseISO(record.occurred_at), "h:mm a");
  } catch {
    // fallback
  }

  const payload = (record.payload as Record<string, any>) || {};

  return (
    <div
      className={twMerge(
        clsx(
          "group relative flex items-start justify-between gap-3 rounded-lg border border-border bg-card p-3.5 shadow-sm transition-all text-left",
          isDone && "bg-muted/20"
        )
      )}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        {/* Status Toggle / Icon */}
        <div className="pt-0.5 shrink-0">
          {record.type === "task" || record.type === "habit" ? (
            <button
              onClick={() => onStatusToggle?.(record)}
              aria-label={isDone ? "Mark as incomplete" : "Mark as completed"}
              className={twMerge(
                clsx(
                  "flex h-5 w-5 items-center justify-center rounded border transition-colors",
                  isDone
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-input bg-background hover:border-foreground/50"
                )
              )}
            >
              {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
            </button>
          ) : record.type === "time" ? (
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Clock className="h-3.5 w-3.5" />
            </div>
          ) : record.type === "money" ? (
            <div
              className={twMerge(
                clsx(
                  "flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold",
                  payload.transaction_type === "income"
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-destructive/10 text-destructive"
                )
              )}
            >
              {payload.transaction_type === "income" ? "+" : "-"}
            </div>
          ) : (
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <BookOpen className="h-3.5 w-3.5" />
            </div>
          )}
        </div>

        {/* Record Details */}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={twMerge(
                clsx(
                  "text-sm font-medium text-foreground tracking-tight break-words",
                  isDone && "line-through text-muted-foreground"
                )
              )}
            >
              {record.title}
            </span>

            {/* Category Badge */}
            {record.category && (
              <Badge colorHex={record.category.color}>
                {record.category.name}
              </Badge>
            )}

            {/* Task Priority Badge */}
            {record.type === "task" && payload.priority && (
              <span
                className={twMerge(
                  clsx(
                    "rounded px-1.5 py-0.2 text-[10px] uppercase font-semibold tracking-wider",
                    payload.priority === "high"
                      ? "bg-destructive/10 text-destructive"
                      : payload.priority === "medium"
                      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      : "bg-muted text-muted-foreground"
                  )
                )}
              >
                {payload.priority}
              </span>
            )}
          </div>

          {/* Sub-details / payload notes */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {timeString && <span>{timeString}</span>}

            {record.type === "time" && (
              <span className="font-medium text-foreground">
                {record.numeric_value} minutes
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
                {payload.transaction_type === "income" ? "+" : "-"}
                {currency}
                {Number(record.numeric_value || 0).toFixed(2)}
              </span>
            )}

            {record.type === "money" && payload.note && (
              <span className="italic truncate max-w-xs">&bull; {payload.note}</span>
            )}

            {record.type === "journal" && payload.mood && (
              <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground">
                Mood: {payload.mood}/5
              </span>
            )}
          </div>

          {/* Journal reflection text snippet */}
          {record.type === "journal" && payload.body && (
            <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed bg-muted/30 p-2 rounded border border-border/40">
              {payload.body}
            </p>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          onClick={() => onEdit?.(record)}
          aria-label="Edit record"
          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <Edit2 className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => onDelete?.(record.id)}
          aria-label="Delete record"
          className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
