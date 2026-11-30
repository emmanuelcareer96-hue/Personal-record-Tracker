"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  Printer,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Award,
} from "lucide-react";

export default function SharedAccountabilityReportPage() {
  const params = useParams();
  const token = params?.token as string;
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/goals/reports?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Unable to load report");
        } else {
          setData(json);
        }
      })
      .catch(() => setError("Network error loading report"))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span>Verifying accountability report token...</span>
      </div>
    );
  }

  if (error || !data?.report) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="max-w-md w-full p-6 rounded-2xl border border-rose-500/30 bg-card text-center space-y-3">
          <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
          <h1 className="text-lg font-bold text-foreground">Report Unavailable</h1>
          <p className="text-xs text-muted-foreground">
            {error || "This report link is invalid or has expired."}
          </p>
        </div>
      </div>
    );
  }

  const { report, recipient, approvedAt } = data;
  const snapshot = report.metrics_snapshot || {};
  const scores = report.scores_by_area || {};

  return (
    <div className="min-h-screen bg-background p-6 md:p-12">
      <div className="max-w-3xl mx-auto p-6 md:p-10 rounded-3xl border border-border bg-card shadow-xl space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Owner-Approved Accountability Report</span>
            </div>
            <h1 className="text-2xl font-black text-foreground">
              Emmanuel Olusola Ayobami — 2027 Emerald Plan
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Prepared for: <strong className="text-foreground">{recipient?.name || "Upline Leadership"}</strong> ({recipient?.role?.replace("_", " ")})
            </p>
          </div>

          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 print:hidden self-start"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>

        {/* Period & Overall Score */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-muted/40 border border-border">
          <div>
            <div className="text-[11px] uppercase font-bold text-muted-foreground">
              {report.review_type} Review Period
            </div>
            <div className="text-sm font-mono font-bold text-foreground">
              {report.period_start} → {report.period_end}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] uppercase font-bold text-muted-foreground">
              Overall Execution Score
            </div>
            <div className="text-2xl font-black text-amber-400 flex items-center justify-end gap-1">
              <Award className="w-5 h-5" />
              <span>{report.score_out_of_10} / 10</span>
            </div>
          </div>
        </div>

        {/* Verified Metrics Snapshot */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl border border-border bg-background/60">
            <div className="text-[10px] text-muted-foreground uppercase">Tasks Executed</div>
            <div className="text-lg font-black text-foreground">
              {snapshot.tasksCompleted ?? 0} / {snapshot.tasksTotal ?? 0}
            </div>
          </div>
          <div className="p-3 rounded-xl border border-border bg-background/60">
            <div className="text-[10px] text-muted-foreground uppercase">Prospects</div>
            <div className="text-lg font-black text-emerald-400">
              {snapshot.prospectsContacted ?? 0}
            </div>
          </div>
          <div className="p-3 rounded-xl border border-border bg-background/60">
            <div className="text-[10px] text-muted-foreground uppercase">Teams Built</div>
            <div className="text-lg font-black text-indigo-400">
              {snapshot.teamsBuilt ?? 0} / 41
            </div>
          </div>
          <div className="p-3 rounded-xl border border-border bg-background/60">
            <div className="text-[10px] text-muted-foreground uppercase">Income (USD)</div>
            <div className="text-lg font-black text-amber-400">
              ${Number(snapshot.incomeEarnedUsd ?? 0).toLocaleString()}
            </div>
          </div>
        </div>

        {/* 5 Goal Area Scores */}
        <div className="grid grid-cols-5 gap-2 text-center">
          {["business", "financial", "health", "spiritual", "material"].map((area) => (
            <div key={area} className="p-2.5 rounded-xl border border-border bg-background/50">
              <div className="text-[10px] capitalize text-muted-foreground">{area}</div>
              <div className="text-sm font-black text-foreground">{scores[area] ?? "-"}/10</div>
            </div>
          ))}
        </div>

        {/* Qualitative Notes */}
        <div className="space-y-3 text-xs">
          {report.wins && (
            <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
              <strong className="text-emerald-400 block mb-1">Key Wins</strong>
              <p className="text-foreground">{report.wins}</p>
            </div>
          )}
          {report.misses && (
            <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5">
              <strong className="text-rose-400 block mb-1">Gaps / Misses</strong>
              <p className="text-foreground">{report.misses}</p>
            </div>
          )}
          {report.lessons && (
            <div className="p-3.5 rounded-xl border border-blue-500/20 bg-blue-500/5">
              <strong className="text-blue-400 block mb-1">Lessons & Adjustments</strong>
              <p className="text-foreground">
                {report.lessons} {report.adjustments ? `• ${report.adjustments}` : ""}
              </p>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-border text-[11px] text-muted-foreground flex justify-between">
          <span>Approved by Emmanuel Olusola Ayobami</span>
          <span>{new Date(approvedAt).toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}
