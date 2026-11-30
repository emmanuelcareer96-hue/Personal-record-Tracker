"use client";

import React, { useState, useEffect, useCallback } from "react";
import { GoalsNav } from "@/components/goals/goals-nav";
import {
  Users,
  Network,
  Trophy,
  Plus,
  Loader2,
  CheckCircle2,
  Phone,
} from "lucide-react";
import {
  ANNUAL_PROSPECTS_TARGET,
  ANNUAL_TEAMS_TARGET,
  ANNUAL_DOWNLINES_TARGET,
  calculateTeamProgress,
} from "@/lib/goals/engine/domain-calculators";
import { EMMANUEL_2027_TEMPLATE } from "@/lib/goals/templates/emmanuel-2027";

interface Prospect {
  id: string;
  full_name: string;
  phone: string | null;
  stage: string;
  source: string;
  notes: string | null;
  created_at: string;
}

interface TeamMember {
  id: string;
  full_name: string;
  team_number: number;
  current_rank: string;
  downlines_count: number;
  status: string;
  join_date: string;
}

const STAGES = [
  { key: "names_list", label: "Names List" },
  { key: "contacted", label: "Contacted" },
  { key: "presentation_done", label: "Presented" },
  { key: "follow_up", label: "Follow-Up" },
  { key: "enrolled", label: "Enrolled" },
  { key: "declined", label: "Declined" },
];

export default function BusinessTrackerPage() {
  const [activeTab, setActiveTab] = useState<"prospects" | "teams" | "ranks">("prospects");
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [teams, setTeams] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [prospectName, setProspectName] = useState("");
  const [prospectPhone, setProspectPhone] = useState("");
  const [prospectSource, setProspectSource] = useState("warm_market");

  const [teamLeaderName, setTeamLeaderName] = useState("");
  const [teamRank, setTeamRank] = useState("Full Distributor");
  const [downlinesCount, setDownlinesCount] = useState("18");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, tRes] = await Promise.all([
        fetch("/api/goals/domain?entity=prospects"),
        fetch("/api/goals/domain?entity=team_members"),
      ]);
      if (pRes.ok) {
        const pData = await pRes.json();
        setProspects(pData.items || []);
      }
      if (tRes.ok) {
        const tData = await tRes.json();
        setTeams(tData.items || []);
      }
    } catch (e) {
      console.warn("Error loading business data:", e);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddProspect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prospectName.trim()) return;
    const res = await fetch("/api/goals/domain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "prospects",
        payload: {
          full_name: prospectName.trim(),
          phone: prospectPhone.trim() || null,
          source: prospectSource,
          stage: "names_list",
        },
      }),
    });
    if (res.ok) {
      setProspectName("");
      setProspectPhone("");
      loadData();
    }
  };

  const handleMoveStage = async (id: string, newStage: string) => {
    setProspects((prev) => prev.map((p) => (p.id === id ? { ...p, stage: newStage } : p)));
    await fetch("/api/goals/domain", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "prospects",
        id,
        updates: { stage: newStage },
      }),
    });
  };

  const handleAddTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamLeaderName.trim()) return;
    const nextNumber = teams.length + 1;
    const res = await fetch("/api/goals/domain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "team_members",
        payload: {
          full_name: teamLeaderName.trim(),
          team_number: nextNumber,
          current_rank: teamRank,
          downlines_count: parseInt(downlinesCount, 10) || 18,
          status: "active",
        },
      }),
    });
    if (res.ok) {
      setTeamLeaderName("");
      loadData();
    }
  };

  const teamStats = calculateTeamProgress(teams);
  const contactedCount = prospects.filter((p) => p.stage !== "names_list").length;

  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
          Business, Prospecting & Team Tree
        </h1>
        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
          2,214 Pure Activity Prospects • 41 New Teams • 738 Downlines • Emerald Director Path
        </p>
      </div>

      <GoalsNav />

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-400 uppercase">
            <span>Prospects Pipeline</span>
            <Users className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {contactedCount} / {ANNUAL_PROSPECTS_TARGET.toLocaleString()}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {prospects.length} total names in list (pure activity target)
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-indigo-400 uppercase">
            <span>Teams Built (Cumulative)</span>
            <Network className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {teamStats.teamsBuilt} / {ANNUAL_TEAMS_TARGET}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {teamStats.teamsRemainingToEmerald} teams remaining to Emerald Director
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-blue-400 uppercase">
            <span>Downlines (Teams × 18)</span>
            <Network className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {teamStats.totalDownlines} / {ANNUAL_DOWNLINES_TARGET}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {teamStats.downlinesRemaining} downlines remaining
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-amber-400 uppercase">
            <span>Final 2027 Rank</span>
            <Trophy className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-amber-400">Emerald Director</div>
          <p className="text-[11px] text-muted-foreground">Target deadline: 31 Dec 2027</p>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2">
        {(
          [
            { key: "prospects", label: "Prospects & Names List" },
            { key: "teams", label: "Team Tree (41 Teams)" },
            { key: "ranks", label: "12-Month Rank Ladder" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === tab.key
                ? "bg-indigo-600 text-white"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-12 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span>Loading business trackers...</span>
        </div>
      ) : activeTab === "prospects" ? (
        <div className="space-y-6">
          {/* Add Prospect Form */}
          <form
            onSubmit={handleAddProspect}
            className="p-4 rounded-2xl border border-border bg-card/60 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Full Name *</label>
              <input
                type="text"
                value={prospectName}
                onChange={(e) => setProspectName(e.target.value)}
                placeholder="e.g. Adebayo Tunde"
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Phone</label>
              <input
                type="text"
                value={prospectPhone}
                onChange={(e) => setProspectPhone(e.target.value)}
                placeholder="080..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Source</label>
              <select
                value={prospectSource}
                onChange={(e) => setProspectSource(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              >
                <option value="warm_market">Warm Market</option>
                <option value="online">Online / Social</option>
                <option value="referral">Referral</option>
                <option value="outreach">Field Outreach</option>
              </select>
            </div>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add to Names List</span>
            </button>
          </form>

          {/* Prospects Table */}
          <div className="rounded-2xl border border-border bg-card/40 overflow-hidden">
            {prospects.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Your 2027 names list is ready. Add your first 200+ names above to start prospecting!
              </div>
            ) : (
              <div className="divide-y divide-border">
                {prospects.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-sm text-foreground">{p.full_name}</div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        {p.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {p.phone}
                          </span>
                        )}
                        <span className="capitalize">{p.source.replace("_", " ")}</span>
                      </div>
                    </div>

                    <select
                      value={p.stage}
                      onChange={(e) => handleMoveStage(p.id, e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-border bg-background text-xs font-semibold text-foreground"
                    >
                      {STAGES.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === "teams" ? (
        <div className="space-y-6">
          {/* Add Team Form */}
          <form
            onSubmit={handleAddTeam}
            className="p-4 rounded-2xl border border-border bg-card/60 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Team Leader Name *</label>
              <input
                type="text"
                value={teamLeaderName}
                onChange={(e) => setTeamLeaderName(e.target.value)}
                placeholder="Team #1 Leader"
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Current Rank</label>
              <input
                type="text"
                value={teamRank}
                onChange={(e) => setTeamRank(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Downlines Count</label>
              <input
                type="number"
                min="0"
                value={downlinesCount}
                onChange={(e) => setDownlinesCount(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Register New Team</span>
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((t) => (
              <div
                key={t.id}
                className="p-4 rounded-2xl border border-border bg-card/60 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold">
                    Team #{t.team_number}
                  </span>
                  <span className="text-xs font-semibold text-emerald-400 capitalize">
                    {t.status}
                  </span>
                </div>
                <div className="text-base font-bold text-foreground">{t.full_name}</div>
                <div className="text-xs text-muted-foreground">
                  Rank: {t.current_rank} • {t.downlines_count} downlines
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* 12-Month Rank Ladder */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {EMMANUEL_2027_TEMPLATE.milestones.map((m, idx) => (
            <div
              key={m.targetDate}
              className="p-4 rounded-2xl border border-border bg-card/60 space-y-2 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-400">
                  Month {idx + 1} • {m.targetDate}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-[10px] font-bold border border-amber-500/20">
                  {m.rankCode}
                </span>
              </div>
              <div>
                <h4 className="text-sm font-black text-foreground">{m.rankName}</h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Achievement: {m.mainAchievement}
                </p>
              </div>
              <div className="pt-2 border-t border-border text-[11px] text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Next: {m.nextAction}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
