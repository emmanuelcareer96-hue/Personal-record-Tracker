"use client";

import React from "react";
import {
  RotateCcw,
  AlertTriangle,
  X,
  TrendingUp,
  ShieldAlert,
} from "lucide-react";

export interface CarryoverItem {
  id: string;
  metric_category: string;
  amount: number;
  consecutive_days: number;
  reason?: string | null;
  goal_type: string;
}

export interface RiskAlertItem {
  id: string;
  alert_type: string;
  severity: "info" | "warning" | "critical";
  title: string;
  message: string;
}

interface CarryoverBannerProps {
  carryovers: CarryoverItem[];
  alerts: RiskAlertItem[];
  onDismissAlert: (id: string) => void;
}

export function CarryoverBanner({
  carryovers,
  alerts,
  onDismissAlert,
}: CarryoverBannerProps) {
  if ((!carryovers || carryovers.length === 0) && (!alerts || alerts.length === 0)) {
    return null;
  }

  const criticalAlerts = alerts.filter((a) => a.severity === "critical");
  const standardAlerts = alerts.filter((a) => a.severity !== "critical");

  return (
    <div className="space-y-3">
      {/* 1. Critical Snowball / Burnout Alerts */}
      {criticalAlerts.map((alert) => (
        <div
          key={alert.id}
          className="p-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 text-rose-200 flex items-start justify-between gap-3 shadow-lg shadow-rose-950/20 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
              <ShieldAlert className="w-5 h-5 text-rose-400 animate-pulse" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-black uppercase tracking-wider border border-rose-500/30">
                  Critical Risk Rule Triggered
                </span>
                <span className="text-xs font-bold text-white">{alert.title}</span>
              </div>
              <p className="text-xs text-rose-200/90 leading-relaxed">{alert.message}</p>
            </div>
          </div>

          <button
            onClick={() => onDismissAlert(alert.id)}
            className="p-1.5 rounded-lg text-rose-400 hover:text-white hover:bg-rose-500/20 transition"
            title="Acknowledge alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}

      {/* 2. Standard Warning / Pacing Alerts */}
      {standardAlerts.map((alert) => (
        <div
          key={alert.id}
          className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-200 flex items-start justify-between gap-3 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              {alert.alert_type === "pacing_catchup" ? (
                <TrendingUp className="w-4 h-4 text-amber-300" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-300" />
              )}
            </div>
            <div className="space-y-0.5">
              <h4 className="text-xs font-bold text-amber-100">{alert.title}</h4>
              <p className="text-xs text-amber-200/80">{alert.message}</p>
            </div>
          </div>

          <button
            onClick={() => onDismissAlert(alert.id)}
            className="p-1 rounded-lg text-amber-400 hover:text-white hover:bg-amber-500/20 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}

      {/* 3. Active Rolled-Over Items Bar */}
      {carryovers.length > 0 && (
        <div className="p-3.5 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider block">
                Automatic Carry-Over Active
              </span>
              <p className="text-xs text-muted-foreground">
                Unmet tasks from yesterday have been rolled into today&apos;s targets:
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            {carryovers.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-card border border-border text-xs font-medium text-foreground"
              >
                <span className="capitalize font-semibold text-indigo-400">
                  {item.metric_category.replace(/_/g, " ")}:
                </span>
                <span>+{item.amount}</span>
                {item.consecutive_days > 1 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    Day {item.consecutive_days}
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
