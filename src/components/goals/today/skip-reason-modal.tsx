"use client";

import React, { useState } from "react";
import { X, AlertTriangle } from "lucide-react";

interface SkipReasonModalProps {
  isOpen: boolean;
  taskTitle: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

const QUICK_REASONS = [
  "Urgent family/client emergency",
  "Downline support meeting took extra time",
  "Traffic & travel delay",
  "Physical fatigue / rest needed",
  "Rescheduled to later timeblock",
];

export function SkipReasonModal({
  isOpen,
  taskTitle,
  onClose,
  onConfirm,
}: SkipReasonModalProps) {
  const [reason, setReason] = useState("");
  const [selectedQuick, setSelectedQuick] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = reason.trim() || selectedQuick;
    if (!finalReason) return;
    onConfirm(finalReason);
    setReason("");
    setSelectedQuick("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4 text-rose-500" />
            <span>Skip Task — Mandatory Reason</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1">
          <h3 className="text-base font-bold text-foreground">{taskTitle}</h3>
          <p className="text-xs text-muted-foreground">
            In our strict tracking operating system, skipped tasks require an explicit reason recorded in your audit log.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground">
              Select or type reason:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_REASONS.map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => {
                    setSelectedQuick(r);
                    setReason(r);
                  }}
                  className={`px-2.5 py-1 text-xs rounded-lg border transition ${
                    selectedQuick === r
                      ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                      : "bg-muted/50 text-muted-foreground border-border hover:bg-muted"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <textarea
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setSelectedQuick("");
              }}
              rows={3}
              placeholder="Explain why this task cannot be completed today..."
              className="w-full mt-2 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/50"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!reason.trim() && !selectedQuick}
              className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold shadow-sm transition"
            >
              Confirm Skip
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
