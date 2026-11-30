"use client";

import React, { useState, useMemo } from "react";
import { GoalsNav } from "@/components/goals/goals-nav";
import {
  CalendarDays,
  Sparkles,
  Users,
  Download,
} from "lucide-react";
import { generate52WeekTracker } from "@/lib/goals/engine/52-week";
import { EMMANUEL_2027_TEMPLATE } from "@/lib/goals/templates/emmanuel-2027";

export default function GoalsCalendarPage() {
  const [selectedQuarter, setSelectedQuarter] = useState<0 | 1 | 2 | 3 | 4>(0);
  const allWeeks = useMemo(() => generate52WeekTracker(2027), []);

  const filteredWeeks =
    selectedQuarter === 0
      ? allWeeks
      : allWeeks.filter((w) => w.quarter === selectedQuarter);

  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
            2027 52-Week Roadmap & Calendar
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
            Launch Weekend (1–3 Jan 2027) • Week 1 starts Monday 4 Jan 2027 • 52 Execution Weeks
          </p>
        </div>

        <a
          href="/api/calendar/feed"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold text-foreground transition flex items-center gap-1.5 self-start sm:self-center"
        >
          <Download className="w-4 h-4 text-indigo-400" />
          <span>Export .ICS Calendar Feed</span>
        </a>
      </div>

      <GoalsNav />

      {/* Launch Weekend Banner */}
      <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-amber-200">
              Launch Weekend: 1 – 3 January 2027 (Pre-Week 1)
            </h3>
            <p className="text-xs text-amber-200/80">
              {EMMANUEL_2027_TEMPLATE.launchWeekend.focus}
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold whitespace-nowrap self-start sm:self-center">
          3-Day Prep
        </span>
      </div>

      {/* Quarter Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {([0, 1, 2, 3, 4] as const).map((q) => (
          <button
            key={q}
            onClick={() => setSelectedQuarter(q)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
              selectedQuarter === q
                ? "bg-indigo-600 text-white"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {q === 0 ? "All 52 Weeks" : `Q${q} 2027`}
          </button>
        ))}
      </div>

      {/* 52-Week Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {filteredWeeks.map((week) => (
          <div
            key={week.weekNumber}
            className="p-4 rounded-2xl border border-border bg-card/60 hover:border-indigo-500/40 transition space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-indigo-400">
                Week {week.weekNumber}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                Q{week.quarter}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
              <CalendarDays className="w-4 h-4 text-blue-400 shrink-0" />
              <span>{week.label}</span>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
              <span className="text-muted-foreground flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                Prospect Target:
              </span>
              <span className="font-mono font-bold text-emerald-400">
                {week.targetProspects} / wk
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
