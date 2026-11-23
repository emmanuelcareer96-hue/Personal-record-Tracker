"use client";

import React, { useState, useEffect } from "react";
import {
  BellRing,
  CheckCircle2,
  Clock,
  FastForward,
  AlertCircle,
  Play,
} from "lucide-react";
import { LocalOccurrence } from "@/lib/goals/sync/db";
import { formatTimeRange } from "@/lib/goals/engine/dates";

interface CurrentTaskBannerProps {
  occurrences: LocalOccurrence[];
  onStartTask: (id: string) => void;
  onCompleteTask: (id: string) => void;
  onSnoozeTask: (id: string) => void;
  onSkipTask: (task: LocalOccurrence) => void;
}

export function CurrentTaskBanner({
  occurrences,
  onStartTask,
  onCompleteTask,
  onSnoozeTask,
  onSkipTask,
}: CurrentTaskBannerProps) {
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    setNowMs(Date.now());
    const interval = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  if (!occurrences || occurrences.length === 0 || nowMs === 0) {
    return null;
  }

  // Find currently active occurrence (start_at <= now <= end_at)
  let activeOccurrence: LocalOccurrence | null = null;
  let nextOccurrence: LocalOccurrence | null = null;

  for (const occ of occurrences) {
    const startMs = new Date(occ.start_at).getTime();
    const endMs = new Date(occ.end_at).getTime();

    if (nowMs >= startMs && nowMs < endMs) {
      activeOccurrence = occ;
      break;
    } else if (nowMs < startMs && !nextOccurrence) {
      nextOccurrence = occ;
    }
  }

  if (activeOccurrence) {
    const endMs = new Date(activeOccurrence.end_at).getTime();
    const remainingSeconds = Math.max(0, Math.floor((endMs - nowMs) / 1000));
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    const countdown = `${mins}m ${String(secs).padStart(2, "0")}s`;

    const isDone = activeOccurrence.status === "done";
    const isSkipped = activeOccurrence.status === "skipped";

    return (
      <div className="p-4 md:p-5 rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-background flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg shadow-indigo-950/20">
        <div className="flex items-start md:items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 animate-pulse">
            <BellRing className="w-5 h-5" />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-black uppercase tracking-wider border border-indigo-500/30">
                Active Timeblock
              </span>
              <span className="text-xs text-muted-foreground font-mono">
                {formatTimeRange(activeOccurrence.start_at, activeOccurrence.end_at)}
              </span>
            </div>

            <h3 className="text-base md:text-lg font-black text-foreground">
              {activeOccurrence.title}
            </h3>

            <div className="flex items-center gap-2 text-xs text-indigo-300 font-medium">
              <Clock className="w-3.5 h-3.5" />
              <span>Ends in: <strong className="font-mono text-white">{countdown}</strong></span>
              {activeOccurrence.target_value > 1 && (
                <span className="text-muted-foreground">
                  • Target: {activeOccurrence.actual_value} / {activeOccurrence.target_value} {activeOccurrence.unit}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 self-end md:self-center">
          {isDone ? (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
              <CheckCircle2 className="w-4 h-4" />
              <span>Completed</span>
            </span>
          ) : isSkipped ? (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-bold border border-rose-500/30">
              <AlertCircle className="w-4 h-4" />
              <span>Skipped</span>
            </span>
          ) : (
            <>
              {activeOccurrence.status === "pending" && (
                <button
                  onClick={() => onStartTask(activeOccurrence!.id)}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition active:scale-95"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start</span>
                </button>
              )}

              <button
                onClick={() => onCompleteTask(activeOccurrence!.id)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition shadow-sm active:scale-95"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark Done</span>
              </button>

              <button
                onClick={() => onSnoozeTask(activeOccurrence!.id)}
                className="px-2.5 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-medium transition"
                title="Snooze 10 minutes"
              >
                +10m
              </button>

              <button
                onClick={() => onSkipTask(activeOccurrence!)}
                className="px-2.5 py-1.5 rounded-xl border border-rose-500/20 text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition"
              >
                Skip
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (nextOccurrence) {
    const startMs = new Date(nextOccurrence.start_at).getTime();
    const diffSeconds = Math.max(0, Math.floor((startMs - nowMs) / 1000));
    const mins = Math.floor(diffSeconds / 60);
    const secs = diffSeconds % 60;
    const until = `${mins}m ${String(secs).padStart(2, "0")}s`;

    return (
      <div className="p-4 rounded-2xl border border-border bg-card/60 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <FastForward className="w-4 h-4 text-indigo-400" />
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
            <span className="text-xs font-semibold text-muted-foreground">
              Next scheduled block:
            </span>
            <span className="text-sm font-bold text-foreground">
              {nextOccurrence.title}
            </span>
            <span className="text-xs text-muted-foreground font-mono">
              ({formatTimeRange(nextOccurrence.start_at, nextOccurrence.end_at)})
            </span>
          </div>
        </div>

        <div className="text-xs font-medium text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full whitespace-nowrap">
          Starts in <strong className="font-mono">{until}</strong>
        </div>
      </div>
    );
  }

  return null;
}
