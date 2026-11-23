"use client";

import React, { useState, useEffect } from "react";
import {
  Users,
  BookOpen,
  Flame,
  DollarSign,
  Plus,
  Play,
  Pause,
  CheckCircle,
  Star,
} from "lucide-react";

interface MetricCountersProps {
  prospectsActual: number;
  prospectsTarget: number;
  bibleActual: number;
  bibleTarget: number;
  prayerActualMinutes: number;
  prayerTargetMinutes?: number;
  incomeToday: number;
  incomeTargetToday: number;
  dayScore: number;
  onIncrementProspect: () => void;
  onIncrementBible: (count: number) => void;
  onSavePrayerMinutes: (minutes: number) => void;
  onLogIncome: (amount: number) => void;
}

export function MetricCounters({
  prospectsActual,
  prospectsTarget,
  bibleActual,
  bibleTarget,
  prayerActualMinutes,
  prayerTargetMinutes = 60,
  incomeToday,
  incomeTargetToday,
  dayScore,
  onIncrementProspect,
  onIncrementBible,
  onSavePrayerMinutes,
  onLogIncome,
}: MetricCountersProps) {
  // Prayer Stopwatch state
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(prayerActualMinutes * 60);
  const [showIncomeInput, setShowIncomeInput] = useState(false);
  const [incomeInputVal, setIncomeInputVal] = useState("");

  useEffect(() => {
    setTimerSeconds(prayerActualMinutes * 60);
  }, [prayerActualMinutes]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          const next = prev + 1;
          if (next % 60 === 0) {
            onSavePrayerMinutes(Math.floor(next / 60));
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, onSavePrayerMinutes]);

  const prayerElapsedMinutes = Math.floor(timerSeconds / 60);
  const prayerElapsedDisplaySec = String(timerSeconds % 60).padStart(2, "0");
  const prayerDisplay = `${String(prayerElapsedMinutes).padStart(2, "0")}:${prayerElapsedDisplaySec}`;

  const handleIncomeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(incomeInputVal);
    if (!isNaN(val) && val >= 0) {
      onLogIncome(val);
      setShowIncomeInput(false);
      setIncomeInputVal("");
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4">
      {/* 1. Prospecting Quick Counter */}
      <div className="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-3 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            <span>Prospecting</span>
          </span>
          <span className="text-[11px] font-semibold text-emerald-400/80">
            Activity Goal
          </span>
        </div>

        <div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black text-foreground">
              {prospectsActual}
            </span>
            <span className="text-sm font-bold text-muted-foreground">
              / {prospectsTarget}
            </span>
            <span className="text-xs text-muted-foreground ml-1">prospects</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Approached/Presented
          </p>
        </div>

        <button
          onClick={onIncrementProspect}
          className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-xs font-bold shadow-md shadow-emerald-900/20 transition flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>+1 Prospect</span>
        </button>
      </div>

      {/* 2. Bible Chapters Quick Counter */}
      <div className="p-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 space-y-3 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
            <BookOpen className="w-4 h-4" />
            <span>Bible Reading</span>
          </span>
          <span className="text-[11px] font-semibold text-blue-400/80">
            1,189 Plan
          </span>
        </div>

        <div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black text-foreground">
              {bibleActual}
            </span>
            <span className="text-sm font-bold text-muted-foreground">
              / {bibleTarget}
            </span>
            <span className="text-xs text-muted-foreground ml-1">chapters</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Finishes Oct 25
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onIncrementBible(1)}
            className="flex-1 py-2 px-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-xs font-bold shadow-md shadow-blue-900/20 transition flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+1 Ch</span>
          </button>
          <button
            onClick={() => onIncrementBible(Math.max(0, bibleTarget - bibleActual))}
            className="py-2 px-2.5 rounded-xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 text-xs font-semibold transition"
            title="Mark all 4 chapters done"
          >
            All 4
          </button>
        </div>
      </div>

      {/* 3. 1-Hour Daily Prayer Stopwatch */}
      <div className="p-4 rounded-2xl border border-violet-500/20 bg-violet-500/5 space-y-3 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-violet-400 uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="w-4 h-4" />
            <span>1-Hr Prayer</span>
          </span>
          <span className="text-[11px] font-semibold text-violet-400/80">
            365 Days
          </span>
        </div>

        <div>
          <div className="flex items-baseline gap-1 font-mono">
            <span className="text-2xl font-black text-foreground">
              {prayerDisplay}
            </span>
            <span className="text-xs font-bold text-muted-foreground">
              / {prayerTargetMinutes}:00
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {prayerElapsedMinutes >= prayerTargetMinutes ? "Target Achieved!" : "05:00 - 06:00 Daily"}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsTimerRunning(!isTimerRunning)}
            className={`flex-1 py-2 px-3 rounded-xl text-white text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              isTimerRunning
                ? "bg-amber-600 hover:bg-amber-500"
                : "bg-violet-600 hover:bg-violet-500"
            }`}
          >
            {isTimerRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>{prayerElapsedMinutes > 0 ? "Resume" : "Start"}</span>
              </>
            )}
          </button>
          <button
            onClick={() => {
              setIsTimerRunning(false);
              setTimerSeconds(60 * 60);
              onSavePrayerMinutes(60);
            }}
            className="p-2 rounded-xl border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 text-violet-300 transition"
            title="Mark 1 Hour Completed"
          >
            <CheckCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4. Daily Income Counter */}
      <div className="p-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 space-y-3 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
            <DollarSign className="w-4 h-4" />
            <span>Income Today</span>
          </span>
          <span className="text-[11px] font-semibold text-indigo-400/80">
            $70.5K Goal
          </span>
        </div>

        <div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black text-foreground">
              ${incomeToday.toLocaleString()}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Target pace: ~${incomeTargetToday}/day
          </p>
        </div>

        {showIncomeInput ? (
          <form onSubmit={handleIncomeSubmit} className="flex items-center gap-1">
            <input
              type="number"
              step="any"
              min="0"
              value={incomeInputVal}
              onChange={(e) => setIncomeInputVal(e.target.value)}
              placeholder="USD"
              autoFocus
              className="w-full px-2 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground"
            />
            <button
              type="submit"
              className="px-2 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold"
            >
              Save
            </button>
          </form>
        ) : (
          <button
            onClick={() => setShowIncomeInput(true)}
            className="w-full py-2 px-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-xs font-bold transition flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Income</span>
          </button>
        )}
      </div>

      {/* 5. Day Score / 10 */}
      <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 space-y-3 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
            <Star className="w-4 h-4 fill-amber-400/20" />
            <span>Day Score</span>
          </span>
          <span className="text-[11px] font-semibold text-amber-400/80">
            Daily Quality
          </span>
        </div>

        <div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black text-amber-400">
              {dayScore.toFixed(1)}
            </span>
            <span className="text-sm font-bold text-muted-foreground">/ 10</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {dayScore >= 8 ? "Excellent Execution" : dayScore >= 5 ? "Consistent Pace" : "Focus on Core Blocks"}
          </p>
        </div>

        <div className="w-full py-2 px-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-center text-xs font-semibold">
          {dayScore >= 8 ? "★ High Standard" : "Daily Discipline"}
        </div>
      </div>
    </div>
  );
}
