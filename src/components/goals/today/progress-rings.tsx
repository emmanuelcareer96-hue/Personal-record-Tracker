"use client";

import React from "react";
import { CheckCircle2, TrendingUp, CalendarDays, Award } from "lucide-react";

interface ProgressRingsProps {
  dayCompletedCount: number;
  dayTotalCount: number;
  weekPercent?: number;
  monthPercent?: number;
  quarterPercent?: number;
}

export function ProgressRings({
  dayCompletedCount,
  dayTotalCount,
  weekPercent = 25,
  monthPercent = 18,
  quarterPercent = 12,
}: ProgressRingsProps) {
  const dayPercent =
    dayTotalCount > 0 ? Math.round((dayCompletedCount / dayTotalCount) * 100) : 0;

  const items = [
    {
      label: "Day Schedule",
      value: `${dayCompletedCount} / ${dayTotalCount}`,
      subtext: `${dayPercent}% completed`,
      percent: dayPercent,
      color: "from-emerald-500 to-teal-400",
      barColor: "bg-emerald-500",
      icon: CheckCircle2,
      textColor: "text-emerald-400",
    },
    {
      label: "Week Pacing",
      value: `${weekPercent}%`,
      subtext: "On track for weekly quota",
      percent: weekPercent,
      color: "from-indigo-500 to-blue-400",
      barColor: "bg-indigo-500",
      icon: TrendingUp,
      textColor: "text-indigo-400",
    },
    {
      label: "Month Target",
      value: `${monthPercent}%`,
      subtext: "Master chart cadence",
      percent: monthPercent,
      color: "from-violet-500 to-purple-400",
      barColor: "bg-violet-500",
      icon: CalendarDays,
      textColor: "text-violet-400",
    },
    {
      label: "Quarter Milestone",
      value: `${quarterPercent}%`,
      subtext: "Q1 Rank targets",
      percent: quarterPercent,
      color: "from-amber-500 to-orange-400",
      barColor: "bg-amber-500",
      icon: Award,
      textColor: "text-amber-400",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="p-4 rounded-2xl border border-border bg-card/60 relative overflow-hidden flex flex-col justify-between space-y-3 shadow-sm hover:border-border/80 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {item.label}
              </span>
              <Icon className={`w-4 h-4 ${item.textColor}`} />
            </div>

            <div className="space-y-1">
              <div className="text-2xl font-black tracking-tight text-foreground">
                {item.value}
              </div>
              <p className="text-[11px] text-muted-foreground">{item.subtext}</p>
            </div>

            {/* Linear Progress Bar */}
            <div className="w-full h-2 rounded-full bg-muted/60 overflow-hidden">
              <div
                className={`h-full rounded-full ${item.barColor} transition-all duration-500 ease-out`}
                style={{ width: `${Math.min(100, Math.max(0, item.percent))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
