"use client";

import React, { useState, useEffect, useCallback } from "react";
import { GoalsNav } from "@/components/goals/goals-nav";
import {
  HeartPulse,
  Moon,
  Droplets,
  Dumbbell,
  Stethoscope,
  CheckCircle2,
  Save,
  Loader2,
} from "lucide-react";

interface HealthLog {
  id: string;
  log_date: string;
  sleep_hours: number;
  water_liters: number;
  exercise_minutes: number;
  checkup_label: string | null;
  checkup_done: boolean;
}

export default function HealthTrackerPage() {
  const [logs, setLogs] = useState<HealthLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [sleepHours, setSleepHours] = useState("6.5");
  const [waterLiters, setWaterLiters] = useState("2.5");
  const [exerciseMinutes, setExerciseMinutes] = useState("30");
  const [savedNotice, setSavedNotice] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/goals/domain?entity=health_logs");
      if (res.ok) {
        const data = await res.json();
        setLogs(data.items || []);
      }
    } catch (e) {
      console.warn("Error loading health logs:", e);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveToday = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split("T")[0];
    const res = await fetch("/api/goals/domain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "health_logs",
        payload: {
          log_date: today,
          sleep_hours: parseFloat(sleepHours) || 6.5,
          water_liters: parseFloat(waterLiters) || 2.5,
          exercise_minutes: parseInt(exerciseMinutes, 10) || 30,
        },
      }),
    });
    if (res.ok) {
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
      loadData();
    }
  };

  const toggleCheckup = async (label: string, date: string) => {
    const existing = logs.find((l) => l.log_date === date);
    const nextDone = !(existing?.checkup_done ?? false);

    await fetch("/api/goals/domain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "health_logs",
        payload: {
          log_date: date,
          checkup_label: label,
          checkup_done: nextDone,
        },
      }),
    });
    loadData();
  };

  const febCheckupDone = logs.some((l) => l.log_date === "2027-02-28" && l.checkup_done);
  const augCheckupDone = logs.some((l) => l.log_date === "2027-08-31" && l.checkup_done);

  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
          Health & Vitality Tracker
        </h1>
        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
          6.5–7.5 hrs Sleep • 30-min Exercise (06:45) • 2.5L Hydration • Semi-Annual Full-Body Checkups
        </p>
      </div>

      <GoalsNav />

      {/* Semi-Annual Medical Checkups */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase">
              <Stethoscope className="w-4 h-4" />
              <span>H1 Full-Body Medical Checkup</span>
            </div>
            <h3 className="text-base font-bold text-foreground">Deadline: 28 February 2027</h3>
            <p className="text-xs text-muted-foreground">Blood pressure, blood panel, physical wellness</p>
          </div>
          <button
            onClick={() => toggleCheckup("H1 Checkup", "2027-02-28")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              febCheckupDone
                ? "bg-emerald-600 text-white"
                : "border border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{febCheckupDone ? "Completed" : "Mark Done"}</span>
          </button>
        </div>

        <div className="p-5 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase">
              <Stethoscope className="w-4 h-4" />
              <span>H2 Full-Body Medical Checkup</span>
            </div>
            <h3 className="text-base font-bold text-foreground">Deadline: 31 August 2027</h3>
            <p className="text-xs text-muted-foreground">Mid-year stamina & health verification</p>
          </div>
          <button
            onClick={() => toggleCheckup("H2 Checkup", "2027-08-31")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              augCheckupDone
                ? "bg-emerald-600 text-white"
                : "border border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{augCheckupDone ? "Completed" : "Mark Done"}</span>
          </button>
        </div>
      </div>

      {/* Daily Health Metrics Form */}
      <form
        onSubmit={handleSaveToday}
        className="p-6 rounded-2xl border border-border bg-card/60 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-rose-400" />
            <span>Log Today&apos;s Health & Recovery Metrics</span>
          </h3>
          {savedNotice && (
            <span className="text-xs font-bold text-emerald-400">Saved!</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Moon className="w-3.5 h-3.5 text-indigo-400" />
              <span>Sleep (Target: 6.5–7.5 hrs)</span>
            </label>
            <input
              type="number"
              step="0.5"
              value={sleepHours}
              onChange={(e) => setSleepHours(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-blue-400" />
              <span>Water Intake (Liters)</span>
            </label>
            <input
              type="number"
              step="0.25"
              value={waterLiters}
              onChange={(e) => setWaterLiters(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5 text-emerald-400" />
              <span>Exercise (Minutes)</span>
            </label>
            <input
              type="number"
              step="5"
              value={exerciseMinutes}
              onChange={(e) => setExerciseMinutes(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Save className="w-4 h-4" />
          <span>Save Daily Health Log</span>
        </button>
      </form>

      {/* Recent Health Logs */}
      <div className="rounded-2xl border border-border bg-card/40 overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="text-sm font-bold text-foreground">Health History</h3>
        </div>
        {loading ? (
          <div className="p-8 flex justify-center text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            No health logs recorded yet. Save your first entry above!
          </div>
        ) : (
          <div className="divide-y divide-border">
            {logs.map((l) => (
              <div key={l.id} className="p-3.5 flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-foreground">{l.log_date}</span>
                <div className="flex items-center gap-4 text-muted-foreground">
                  <span>Sleep: {l.sleep_hours}h</span>
                  <span>Water: {l.water_liters}L</span>
                  <span>Exercise: {l.exercise_minutes}m</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
