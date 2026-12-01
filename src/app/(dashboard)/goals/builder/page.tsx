"use client";

import React, { useState, useEffect, useCallback } from "react";
import { GoalsNav } from "@/components/goals/goals-nav";
import {
  Wand2,
  Plus,
  CheckCircle2,
  Loader2,
  Layers,
} from "lucide-react";

interface PlanItem {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  status: string;
}

export default function CustomPlanBuilderPage() {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);

  // Builder form fields
  const [title, setTitle] = useState("");
  const [vision, setVision] = useState("");
  const [year, setYear] = useState("2028");
  const [areaKey, setAreaKey] = useState<
    "business" | "financial" | "health" | "spiritual" | "material"
  >("business");
  const [krTitle, setKrTitle] = useState("Client Outreach & Presentations");
  const [krUnit, setKrUnit] = useState("clients");
  const [krTarget, setKrTarget] = useState("1200");
  const [milestoneName, setMilestoneName] = useState("Year-End Executive Milestone");
  const [milestoneDate, setMilestoneDate] = useState("2028-12-31");

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/goals/builder");
      if (res.ok) {
        const data = await res.json();
        setPlans(data.plans || []);
      }
    } catch (e) {
      console.warn("Failed to load plans:", e);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleBuildPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !vision.trim()) return;

    setCreating(true);
    setCreatedBanner(null);
    try {
      const res = await fetch("/api/goals/builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          vision: vision.trim(),
          year: parseInt(year, 10) || 2028,
          areaKey,
          keyResults: [
            {
              title: krTitle.trim(),
              unit: krUnit.trim() || "units",
              targetTotal: parseInt(krTarget, 10) || 100,
            },
          ],
          milestones: [
            {
              targetDate: milestoneDate,
              rankCode: "M1",
              rankName: milestoneName.trim(),
              mainAchievement: `Complete ${krTarget} ${krUnit}`,
            },
          ],
        }),
      });

      if (res.ok) {
        setCreatedBanner(`Custom Annual Plan "${title}" generated and activated!`);
        setTitle("");
        setVision("");
        await loadPlans();
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
          Generic Goal Plan Builder
        </h1>
        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
          Commercial Annual Plan Engine • Create custom templates, key results, and milestone ladders for any year
        </p>
      </div>

      <GoalsNav />

      {createdBanner && (
        <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{createdBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Builder Form */}
        <form
          onSubmit={handleBuildPlan}
          className="lg:col-span-2 p-6 rounded-2xl border border-border bg-card/60 space-y-5"
        >
          <div className="flex items-center gap-2 text-base font-bold text-foreground pb-3 border-b border-border">
            <Wand2 className="w-5 h-5 text-indigo-400" />
            <span>Build Custom Annual Goal Plan</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-foreground">Plan Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 2028 Expansion & Leadership Blueprint"
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Target Year</label>
              <input
                type="number"
                min="2026"
                max="2035"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Vision Statement *</label>
            <textarea
              rows={2}
              value={vision}
              onChange={(e) => setVision(e.target.value)}
              placeholder="Write your clear, measurable annual vision commitment..."
              required
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Primary Area</label>
              <select
                value={areaKey}
                onChange={(e) => setAreaKey(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              >
                <option value="business">Business</option>
                <option value="financial">Financial</option>
                <option value="health">Health</option>
                <option value="spiritual">Spiritual</option>
                <option value="material">Material</option>
              </select>
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-foreground">Primary Key Result</label>
              <input
                type="text"
                value={krTitle}
                onChange={(e) => setKrTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Annual Target ({krUnit})</label>
              <input
                type="number"
                min="1"
                value={krTarget}
                onChange={(e) => setKrTarget(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Unit Label</label>
              <input
                type="text"
                value={krUnit}
                onChange={(e) => setKrUnit(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Milestone Name</label>
              <input
                type="text"
                value={milestoneName}
                onChange={(e) => setMilestoneName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Milestone Deadline</label>
              <input
                type="date"
                value={milestoneDate}
                onChange={(e) => setMilestoneDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Generate & Instantiate Annual Plan</span>
          </button>
        </form>

        {/* Active & Historical Plans */}
        <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Layers className="w-4 h-4 text-emerald-400" />
            <span>Your Instantiated Plans</span>
          </div>

          {loading ? (
            <div className="py-6 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : plans.length === 0 ? (
            <p className="text-xs text-muted-foreground">No plans found.</p>
          ) : (
            <div className="space-y-2.5">
              {plans.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl border border-border bg-background/60 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground truncate">{p.title}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase">
                      {p.status}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-muted-foreground">
                    {p.start_date} → {p.end_date}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
