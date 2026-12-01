"use client";

import React, { useState, useEffect } from "react";
import { GoalsNav } from "@/components/goals/goals-nav";
import {
  BarChart3,
  Flame,
  Trophy,
  Clock,
  Loader2,
  Calendar,
} from "lucide-react";
import { InsightsSummary } from "@/lib/goals/engine/insights";

export default function InsightsPage() {
  const [insights, setInsights] = useState<InsightsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/goals/insights")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.insights) setInsights(d.insights);
      })
      .finally(() => setLoading(false));
  }, []);

  const levelColor = (lvl: number) => {
    switch (lvl) {
      case 4:
        return "bg-emerald-500 border-emerald-400";
      case 3:
        return "bg-emerald-600/70 border-emerald-500/60";
      case 2:
        return "bg-amber-500/60 border-amber-400/50";
      case 1:
        return "bg-indigo-500/40 border-indigo-400/40";
      default:
        return "bg-muted border-border";
    }
  };

  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
          Execution Insights & Productivity Analytics
        </h1>
        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
          Consistency Heatmap • Streak Records (≥ 70% Daily Threshold) • Time-of-Day Block Analysis
        </p>
      </div>

      <GoalsNav />

      {loading ? (
        <div className="p-12 flex justify-center text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span>Analyzing execution history...</span>
        </div>
      ) : !insights ? (
        <div className="p-8 rounded-2xl border border-border bg-card/40 text-center text-xs text-muted-foreground">
          Unable to load insights data.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-400 uppercase">
                <span>Current Streak</span>
                <Flame className="w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-foreground">
                {insights.currentStreakDays} days
              </div>
              <p className="text-[11px] text-muted-foreground">Consecutive days ≥ 70%</p>
            </div>

            <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-amber-400 uppercase">
                <span>Longest Streak</span>
                <Trophy className="w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-foreground">
                {insights.longestStreakDays} days
              </div>
              <p className="text-[11px] text-muted-foreground">Personal best record</p>
            </div>

            <div className="p-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-indigo-400 uppercase">
                <span>Overall Completion</span>
                <BarChart3 className="w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-foreground">
                {insights.overallCompletionRate}%
              </div>
              <p className="text-[11px] text-muted-foreground">Across all scheduled blocks</p>
            </div>

            <div className="p-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-blue-400 uppercase">
                <span>Days Tracked</span>
                <Calendar className="w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-foreground">
                {insights.totalDaysTracked}
              </div>
              <p className="text-[11px] text-muted-foreground">Active command days logged</p>
            </div>
          </div>

          {/* Time of Day Productivity */}
          <div className="p-6 rounded-2xl border border-border bg-card/60 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Clock className="w-4 h-4 text-indigo-400" />
              <span>Time-of-Day Productivity Breakdown</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {insights.timeOfDay.map((b) => (
                <div
                  key={b.bucket}
                  className="p-4 rounded-xl border border-border bg-background/60 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-foreground">{b.bucket}</span>
                    <span className="font-mono text-indigo-400">{b.completionRate}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 transition-all"
                      style={{ width: `${b.completionRate}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {b.completed} / {b.total} blocks completed
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Consistency Heatmap */}
          <div className="p-6 rounded-2xl border border-border bg-card/60 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">Daily Consistency Heatmap</h3>
              <span className="text-[11px] text-muted-foreground">
                Darker emerald = ≥ 90% execution
              </span>
            </div>

            {insights.heatmap.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">
                Start completing daily timetable blocks on Today Command Screen to populate your heatmap.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {insights.heatmap.map((cell) => (
                  <div
                    key={cell.date}
                    title={`${cell.date}: ${cell.completed}/${cell.total} (${cell.ratePercent}%)`}
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center text-[10px] font-mono font-bold text-white ${levelColor(
                      cell.level
                    )}`}
                  >
                    {cell.date.slice(-2)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
