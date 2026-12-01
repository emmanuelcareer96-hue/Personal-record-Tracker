"use client";

import React, { useState, useEffect } from "react";
import { GoalsNav } from "@/components/goals/goals-nav";
import {
  ShieldCheck,
  Bell,
  Users,
  Activity,
  AlertTriangle,
  Loader2,
} from "lucide-react";

export default function GoalsAdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/goals/admin")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Access denied");
        } else {
          setData(json);
        }
      })
      .catch(() => setError("Network error"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
          <ShieldCheck className="w-4 h-4" />
          <span>Owner-Only Telemetry</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
          Command Center Operations & Admin Dashboard
        </h1>
        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
          Notification Dispatcher Health • Active Premium Entitlements • Security Audit Trail
        </p>
      </div>

      <GoalsNav />

      {loading ? (
        <div className="p-12 flex justify-center text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span>Loading system metrics...</span>
        </div>
      ) : error ? (
        <div className="p-8 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-center space-y-2">
          <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
          <h3 className="text-sm font-bold text-foreground">Restricted Area</h3>
          <p className="text-xs text-rose-300">{error}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-400 uppercase">
                <span>Delivery Rate</span>
                <Bell className="w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-foreground">
                {data.metrics.deliveryRatePercent}%
              </div>
              <p className="text-[11px] text-muted-foreground">
                {data.metrics.deliveredCount} delivered / {data.metrics.failedCount} failed
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-indigo-400 uppercase">
                <span>Pending Jobs</span>
                <Activity className="w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-foreground">
                {data.metrics.pendingNotifications}
              </div>
              <p className="text-[11px] text-muted-foreground">Queued in notification_schedule</p>
            </div>

            <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-amber-400 uppercase">
                <span>Active Entitlements</span>
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-foreground">
                {data.metrics.activeEntitlements}
              </div>
              <p className="text-[11px] text-muted-foreground">Goals Command Center grants</p>
            </div>

            <div className="p-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-blue-400 uppercase">
                <span>Total Accounts</span>
                <Users className="w-4 h-4" />
              </div>
              <div className="text-3xl font-black text-foreground">
                {data.metrics.totalProfiles}
              </div>
              <p className="text-[11px] text-muted-foreground">Registered workspace profiles</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Notification Logs */}
            <div className="rounded-2xl border border-border bg-card/40 overflow-hidden">
              <div className="p-4 border-b border-border">
                <h3 className="text-sm font-bold text-foreground">Recent Notification Dispatches</h3>
              </div>
              {data.recentLogs.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  No notification dispatch logs recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-border text-xs">
                  {data.recentLogs.map((log: any) => (
                    <div key={log.id} className="p-3 flex items-center justify-between">
                      <div>
                        <span className="font-bold uppercase text-indigo-400">{log.channel}</span>
                        <span className="text-muted-foreground ml-2">
                          {new Date(log.dispatched_at).toLocaleString()}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          log.status === "delivered"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-rose-500/20 text-rose-300"
                        }`}
                      >
                        {log.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Security Audit Trail */}
            <div className="rounded-2xl border border-border bg-card/40 overflow-hidden">
              <div className="p-4 border-b border-border">
                <h3 className="text-sm font-bold text-foreground">Security & Role Audit Log</h3>
              </div>
              {data.auditLogs.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  No audit events recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-border text-xs">
                  {data.auditLogs.map((a: any) => (
                    <div key={a.id} className="p-3 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-foreground">{a.action}</span>
                        <div className="text-[10px] text-muted-foreground">
                          {new Date(a.created_at).toLocaleString()}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {a.actor_id?.slice(0, 8)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
