"use client";

import React from "react";
import {
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  AlertCircle,
  Sparkles,
  Flame,
  BookOpen,
  Users,
  Briefcase,
  Utensils,
  Dumbbell,
  FileCheck,
  Moon,
} from "lucide-react";
import { LocalOccurrence } from "@/lib/goals/sync/db";
import { formatTimeRange } from "@/lib/goals/engine/dates";

interface TimelineListProps {
  occurrences: LocalOccurrence[];
  onStartTask: (id: string) => void;
  onCompleteTask: (id: string) => void;
  onSnoozeTask: (id: string) => void;
  onSkipTask: (task: LocalOccurrence) => void;
}

export function TimelineList({
  occurrences,
  onStartTask,
  onCompleteTask,
  onSnoozeTask,
  onSkipTask,
}: TimelineListProps) {
  if (!occurrences || occurrences.length === 0) {
    return (
      <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-card/30">
        <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <h4 className="text-sm font-bold text-foreground">No timetable blocks for this date</h4>
        <p className="text-xs text-muted-foreground mt-1">
          Occurrences are automatically generated according to your 2027 Action Plan rules.
        </p>
      </div>
    );
  }

  const getCategoryTheme = (category: string) => {
    switch (category) {
      case "spiritual_prayer":
        return {
          icon: Flame,
          color: "text-violet-400 bg-violet-500/10 border-violet-500/20",
          dot: "bg-violet-400",
        };
      case "spiritual_bible":
        return {
          icon: BookOpen,
          color: "text-blue-400 bg-blue-500/10 border-blue-500/20",
          dot: "bg-blue-400",
        };
      case "business_prospecting":
        return {
          icon: Users,
          color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
          dot: "bg-emerald-400",
        };
      case "health_exercise":
        return {
          icon: Dumbbell,
          color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
          dot: "bg-cyan-400",
        };
      case "growth_reading":
        return {
          icon: Sparkles,
          color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
          dot: "bg-amber-400",
        };
      case "health_nutrition":
        return {
          icon: Utensils,
          color: "text-lime-400 bg-lime-500/10 border-lime-500/20",
          dot: "bg-lime-400",
        };
      case "review_daily":
      case "review_weekly":
        return {
          icon: FileCheck,
          color: "text-rose-400 bg-rose-500/10 border-rose-500/20",
          dot: "bg-rose-400",
        };
      case "business_night":
        return {
          icon: Moon,
          color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
          dot: "bg-indigo-400",
        };
      default:
        return {
          icon: Briefcase,
          color: "text-slate-400 bg-slate-500/10 border-slate-500/20",
          dot: "bg-slate-400",
        };
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
          Today&apos;s Timetable Execution
        </h3>
        <span className="text-xs text-muted-foreground font-semibold">
          {occurrences.length} Scheduled Blocks
        </span>
      </div>

      <div className="space-y-2.5">
        {occurrences.map((occ) => {
          const theme = getCategoryTheme(occ.task_category);
          const Icon = theme.icon;
          const isDone = occ.status === "done";
          const isInProgress = occ.status === "in_progress";
          const isSkipped = occ.status === "skipped";
          const isCarried = occ.status === "carried" || occ.carry_count > 0;

          return (
            <div
              key={occ.id}
              className={`p-3.5 md:p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isDone
                  ? "border-emerald-500/20 bg-emerald-500/5 opacity-85"
                  : isInProgress
                  ? "border-indigo-500/40 bg-indigo-500/10 shadow-sm"
                  : isSkipped
                  ? "border-rose-500/20 bg-rose-500/5 opacity-70"
                  : "border-border bg-card/60 hover:bg-card/90"
              }`}
            >
              {/* Left Column: Icon + Time + Title */}
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${theme.color}`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-muted-foreground">
                      {formatTimeRange(occ.start_at, occ.end_at)}
                    </span>

                    {isInProgress && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider border border-indigo-500/30 animate-pulse">
                        In Progress
                      </span>
                    )}

                    {isDone && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/30">
                        Done
                      </span>
                    )}

                    {isSkipped && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-bold uppercase tracking-wider border border-rose-500/30">
                        Skipped
                      </span>
                    )}

                    {isCarried && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold uppercase tracking-wider border border-amber-500/30 flex items-center gap-1">
                        <RotateCcw className="w-2.5 h-2.5" />
                        <span>Carried Over</span>
                      </span>
                    )}
                  </div>

                  <h4
                    className={`text-sm md:text-base font-bold text-foreground ${
                      isDone ? "line-through text-muted-foreground" : ""
                    }`}
                  >
                    {occ.title}
                  </h4>

                  {/* Details & Target Values */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {occ.target_value > 1 && (
                      <span>
                        Target: <strong className="text-foreground">{occ.actual_value} / {occ.target_value}</strong> {occ.unit}
                      </span>
                    )}
                    {isSkipped && occ.skip_reason && (
                      <span className="text-rose-400 italic">
                        Reason: {occ.skip_reason}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive Actions */}
              <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                {isDone ? (
                  <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400 px-2 py-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>Completed</span>
                  </span>
                ) : isSkipped ? (
                  <span className="flex items-center gap-1 text-xs font-semibold text-rose-400 px-2 py-1">
                    <AlertCircle className="w-4 h-4" />
                    <span>Skipped</span>
                  </span>
                ) : (
                  <>
                    {occ.status === "pending" && (
                      <button
                        onClick={() => onStartTask(occ.id)}
                        className="px-2.5 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition flex items-center gap-1"
                      >
                        <Play className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Start</span>
                      </button>
                    )}

                    <button
                      onClick={() => onCompleteTask(occ.id)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold transition flex items-center gap-1 shadow-sm"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Done</span>
                    </button>

                    <button
                      onClick={() => onSnoozeTask(occ.id)}
                      className="px-2 py-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground text-xs transition"
                      title="Snooze 10 minutes"
                    >
                      +10m
                    </button>

                    <button
                      onClick={() => onSkipTask(occ)}
                      className="px-2 py-1.5 rounded-xl border border-rose-500/20 text-rose-400 hover:bg-rose-500/10 text-xs transition"
                    >
                      Skip
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
