"use client";

import React, { useState, useEffect, useCallback } from "react";
import { GoalsNav } from "@/components/goals/goals-nav";
import {
  FileCheck2,
  Share2,
  Printer,
  CheckCircle2,
  Loader2,
  Users,
  Copy,
  Check,
  Sparkles,
} from "lucide-react";
import {
  ReviewType,
  AreaScores,
  MetricsSnapshot,
  calculateAverageAreaScore,
} from "@/lib/goals/engine/reviews";
import { getLocalDateString } from "@/lib/goals/engine/dates";

interface ReviewRecord {
  id: string;
  review_type: ReviewType;
  period_start: string;
  period_end: string;
  score_out_of_10: number;
  wins: string | null;
  misses: string | null;
  lessons: string | null;
  adjustments: string | null;
  status: string;
  completed_at: string | null;
}

interface Recipient {
  id: string;
  name: string;
  role: string;
  cadence: string;
}

interface Delivery {
  id: string;
  share_token: string;
  token_expires_at: string;
  delivery_status: string;
  accountability_recipients?: { name: string; role: string } | null;
  reviews?: { review_type: string; period_start: string; period_end: string } | null;
}

const REVIEW_TYPES: Array<{ key: ReviewType; label: string }> = [
  { key: "daily", label: "Daily Review" },
  { key: "weekly", label: "Weekly (Friday)" },
  { key: "monthly", label: "Monthly" },
  { key: "q1_3m", label: "3-Month (Q1)" },
  { key: "q2_6m", label: "6-Month (Q2)" },
  { key: "q3_9m", label: "9-Month (Q3)" },
  { key: "q4_12m", label: "12-Month (Q4)" },
  { key: "annual", label: "Annual 2027" },
];

export default function ReviewsAndReportsPage() {
  const [reviewType, setReviewType] = useState<ReviewType>("weekly");
  const [periodStart, setPeriodStart] = useState(() => getLocalDateString());
  const [periodEnd, setPeriodEnd] = useState(() => getLocalDateString());
  const [snapshot, setSnapshot] = useState<MetricsSnapshot | null>(null);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Wizard fields
  const [scores, setScores] = useState<AreaScores>({
    business: 8,
    financial: 8,
    health: 8,
    spiritual: 9,
    material: 7,
  });
  const [wins, setWins] = useState("");
  const [misses, setMisses] = useState("");
  const [lessons, setLessons] = useState("");
  const [adjustments, setAdjustments] = useState("");
  const [top1, setTop1] = useState("");
  const [top2, setTop2] = useState("");
  const [top3, setTop3] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [revRes, repRes] = await Promise.all([
        fetch(`/api/goals/reviews?periodStart=${periodStart}&periodEnd=${periodEnd}`),
        fetch("/api/goals/reports"),
      ]);
      if (revRes.ok) {
        const data = await revRes.json();
        setReviews(data.reviews || []);
        setRecipients(data.recipients || []);
        setSnapshot(data.snapshot || null);
      }
      if (repRes.ok) {
        const repData = await repRes.json();
        setDeliveries(repData.deliveries || []);
      }
    } catch (e) {
      console.warn("Failed to load reviews:", e);
    }
    setLoading(false);
  }, [periodStart, periodEnd]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCompleteReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/goals/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          review_type: reviewType,
          period_start: periodStart,
          period_end: periodEnd,
          scores_by_area: scores,
          metrics_snapshot: snapshot || {},
          tomorrow_top_3: [top1, top2, top3].filter(Boolean),
          wins,
          misses,
          lessons,
          adjustments,
        }),
      });
      if (res.ok) {
        setWins("");
        setMisses("");
        setLessons("");
        setAdjustments("");
        setTop1("");
        setTop2("");
        setTop3("");
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleApproveAndShare = async (reviewId: string, recipientId: string) => {
    const res = await fetch("/api/goals/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId, recipientId, channel: "share_link", expiresDays: 14 }),
    });
    if (res.ok) {
      loadData();
    }
  };

  const copyShareUrl = (token: string) => {
    const url = `${window.location.origin}/goals/share/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2500);
  };

  const overallScore = calculateAverageAreaScore(scores);

  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
            Reviews & Upline Accountability Reports
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
            Daily, Weekly (Friday), Monthly, Quarterly & Annual Reviews • Sponsor & Upline Share Links • PDF Export
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold text-foreground transition flex items-center gap-1.5 self-start sm:self-center"
        >
          <Printer className="w-4 h-4 text-indigo-400" />
          <span>Print / Save PDF</span>
        </button>
      </div>

      <div className="print:hidden">
        <GoalsNav />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Review Wizard */}
        <div className="lg:col-span-2 space-y-6">
          <form
            onSubmit={handleCompleteReview}
            className="p-6 rounded-2xl border border-border bg-card/60 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-indigo-400" />
                <h2 className="text-base font-bold text-foreground">
                  Structured Review Wizard
                </h2>
              </div>
              <div className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-black">
                Overall Score: {overallScore} / 10
              </div>
            </div>

            {/* Cadence & Period Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Review Cadence</label>
                <select
                  value={reviewType}
                  onChange={(e) => setReviewType(e.target.value as ReviewType)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
                >
                  {REVIEW_TYPES.map((rt) => (
                    <option key={rt.key} value={rt.key}>
                      {rt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Period Start</label>
                <input
                  type="date"
                  value={periodStart}
                  onChange={(e) => setPeriodStart(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Period End</label>
                <input
                  type="date"
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
                />
              </div>
            </div>

            {/* Auto-Compiled Metrics Snapshot */}
            {snapshot && (
              <div className="p-4 rounded-xl border border-indigo-500/20 bg-indigo-500/5 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Pre-Filled Period Metrics ({snapshot.periodStart} to {snapshot.periodEnd})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-background/70 border border-border">
                    <div className="text-[10px] text-muted-foreground">Tasks Done</div>
                    <div className="font-mono font-bold text-foreground">
                      {snapshot.tasksCompleted} / {snapshot.tasksTotal}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-background/70 border border-border">
                    <div className="text-[10px] text-muted-foreground">Prospects</div>
                    <div className="font-mono font-bold text-emerald-400">
                      {snapshot.prospectsContacted}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-background/70 border border-border">
                    <div className="text-[10px] text-muted-foreground">Teams Built</div>
                    <div className="font-mono font-bold text-indigo-400">
                      {snapshot.teamsBuilt} / 41
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-background/70 border border-border">
                    <div className="text-[10px] text-muted-foreground">Income</div>
                    <div className="font-mono font-bold text-amber-400">
                      ${snapshot.incomeEarnedUsd.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-background/70 border border-border">
                    <div className="text-[10px] text-muted-foreground">Bible / Prayer</div>
                    <div className="font-mono font-bold text-blue-400">
                      {snapshot.bibleChaptersRead}ch • {snapshot.prayerHours}h
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 5-Area Score Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {(["business", "financial", "health", "spiritual", "material"] as const).map(
                (area) => (
                  <div
                    key={area}
                    className="p-3 rounded-xl border border-border bg-background/50 space-y-1.5"
                  >
                    <div className="flex justify-between text-xs capitalize">
                      <span className="font-semibold text-foreground">{area}</span>
                      <span className="font-mono font-bold text-indigo-400">
                        {scores[area]}/10
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={scores[area]}
                      onChange={(e) =>
                        setScores((prev) => ({
                          ...prev,
                          [area]: parseInt(e.target.value, 10),
                        }))
                      }
                      className="w-full accent-indigo-500"
                    />
                  </div>
                )
              )}
            </div>

            {/* Reflections */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Key Wins</label>
                <textarea
                  rows={2}
                  value={wins}
                  onChange={(e) => setWins(e.target.value)}
                  placeholder="What went well?"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Misses / Gaps</label>
                <textarea
                  rows={2}
                  value={misses}
                  onChange={(e) => setMisses(e.target.value)}
                  placeholder="Where did you fall short?"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Lessons Learned</label>
                <textarea
                  rows={2}
                  value={lessons}
                  onChange={(e) => setLessons(e.target.value)}
                  placeholder="Key insight from this period..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Next Period Adjustments</label>
                <textarea
                  rows={2}
                  value={adjustments}
                  onChange={(e) => setAdjustments(e.target.value)}
                  placeholder="What will you change?"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
                />
              </div>
            </div>

            {/* Tomorrow / Next Period Top 3 */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground">
                Next Period Top 3 Non-Negotiable Priorities
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={top1}
                  onChange={(e) => setTop1(e.target.value)}
                  placeholder="1. Priority #1"
                  className="px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
                />
                <input
                  type="text"
                  value={top2}
                  onChange={(e) => setTop2(e.target.value)}
                  placeholder="2. Priority #2"
                  className="px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
                />
                <input
                  type="text"
                  value={top3}
                  onChange={(e) => setTop3(e.target.value)}
                  placeholder="3. Priority #3"
                  className="px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 print:hidden"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>Complete & Lock Review</span>
            </button>
          </form>
        </div>

        {/* Right Column: Uplines & Accountability Sharing */}
        <div className="space-y-6 print:hidden">
          <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>Accountability Uplines</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Owner-approved reports generate a secure 14-day view link for your Sponsor & Uplines.
            </p>

            {loading ? (
              <div className="py-4 flex justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-3">
                {recipients.map((rec) => {
                  const latestReview = reviews[0];
                  return (
                    <div
                      key={rec.id}
                      className="p-3 rounded-xl border border-border bg-background/60 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">{rec.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 uppercase font-bold">
                          {rec.role.replace("_", " ")}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground capitalize">
                        Cadence: {rec.cadence.replace(/_/g, " ")}
                      </div>
                      {latestReview ? (
                        <button
                          onClick={() => handleApproveAndShare(latestReview.id, rec.id)}
                          className="w-full py-1.5 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Approve & Share Latest Review</span>
                        </button>
                      ) : (
                        <div className="text-[11px] text-amber-400 italic">
                          Complete a review first to share.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Generated Share Links */}
          {deliveries.length > 0 && (
            <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Active Share Links
              </h3>
              <div className="space-y-2">
                {deliveries.map((del) => (
                  <div
                    key={del.id}
                    className="p-2.5 rounded-xl border border-border bg-background/70 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="truncate">
                      <div className="font-bold text-foreground truncate">
                        {del.accountability_recipients?.name || "Upline Report"}
                      </div>
                      <div className="text-[10px] text-muted-foreground capitalize">
                        {del.reviews?.review_type} • Status: {del.delivery_status}
                      </div>
                    </div>
                    <button
                      onClick={() => copyShareUrl(del.share_token)}
                      className="px-2.5 py-1.5 rounded-lg border border-border hover:bg-muted text-xs font-semibold flex items-center gap-1 shrink-0"
                    >
                      {copiedToken === del.share_token ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Completed Reviews History */}
      <div className="rounded-2xl border border-border bg-card/40 overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="text-sm font-bold text-foreground">Completed Reviews</h3>
        </div>
        {reviews.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            No reviews completed yet. Use the wizard above to log your first review.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {reviews.map((rev) => (
              <div key={rev.id} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase">
                      {rev.review_type}
                    </span>
                    <span className="text-xs font-mono text-foreground font-bold">
                      {rev.period_start} → {rev.period_end}
                    </span>
                  </div>
                  <span className="text-sm font-black text-amber-400">
                    {rev.score_out_of_10} / 10
                  </span>
                </div>
                {rev.wins && (
                  <p className="text-xs text-muted-foreground">
                    <strong className="text-emerald-400">Wins:</strong> {rev.wins}
                  </p>
                )}
                {rev.lessons && (
                  <p className="text-xs text-muted-foreground">
                    <strong className="text-blue-400">Lessons:</strong> {rev.lessons}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
