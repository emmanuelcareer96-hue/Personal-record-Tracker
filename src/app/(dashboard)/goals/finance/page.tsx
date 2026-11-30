"use client";

import React, { useState, useEffect, useCallback } from "react";
import { GoalsNav } from "@/components/goals/goals-nav";
import {
  DollarSign,
  PiggyBank,
  TrendingUp,
  Plus,
  Loader2,
  Calendar,
} from "lucide-react";
import {
  ANNUAL_INCOME_TARGET_USD,
  ANNUAL_SAVINGS_TARGET_USD,
  MONTHLY_INCOME_TARGETS,
  calculateIncomeStats,
} from "@/lib/goals/engine/domain-calculators";

interface IncomeEntry {
  id: string;
  entry_date: string;
  amount_usd: number;
  savings_allocated_usd: number;
  source: string;
  notes: string | null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function FinanceTrackerPage() {
  const [entries, setEntries] = useState<IncomeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [amountInput, setAmountInput] = useState("");
  const [sourceInput, setSourceInput] = useState("Business Commission");
  const [dateInput, setDateInput] = useState(() => new Date().toISOString().split("T")[0]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/goals/domain?entity=income_entries");
      if (res.ok) {
        const data = await res.json();
        setEntries(data.items || []);
      }
    } catch (e) {
      console.warn("Failed to load finance entries:", e);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLogIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(amountInput);
    if (isNaN(amount) || amount <= 0) return;

    const savings = Math.round(amount * 0.1 * 100) / 100;
    const res = await fetch("/api/goals/domain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "income_entries",
        payload: {
          entry_date: dateInput,
          amount_usd: amount,
          savings_allocated_usd: savings,
          source: sourceInput.trim() || "Business Commission",
        },
      }),
    });

    if (res.ok) {
      setAmountInput("");
      loadData();
    }
  };

  const currentMonth = new Date().getMonth() + 1;
  const stats = calculateIncomeStats(entries, currentMonth, 30);

  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
          Financial Command & 10% Savings
        </h1>
        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
          $70,500 Annual Income Target • Mandatory 10% Savings Rule ($7,050) • Variance & Pace Projection
        </p>
      </div>

      <GoalsNav />

      {/* Top Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-indigo-400 uppercase">
            <span>Total Earned (2027)</span>
            <DollarSign className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-foreground">
            ${stats.totalEarnedUsd.toLocaleString()} / ${ANNUAL_INCOME_TARGET_USD.toLocaleString()}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {stats.percentOfAnnualGoal}% of annual goal
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-400 uppercase">
            <span>10% Savings Reserve</span>
            <PiggyBank className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-emerald-400">
            ${stats.totalSavingsUsd.toLocaleString()} / ${ANNUAL_SAVINGS_TARGET_USD.toLocaleString()}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Automatically saves 10% of every entry
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-amber-400 uppercase">
            <span>Target Variance</span>
            <Calendar className="w-4 h-4" />
          </div>
          <div
            className={`text-2xl font-black ${
              stats.varianceUsd >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {stats.varianceUsd >= 0 ? "+" : ""}${stats.varianceUsd.toLocaleString()}
          </div>
          <p className="text-[11px] text-muted-foreground">
            vs ${stats.cumulativeTargetThroughMonth.toLocaleString()} cumulative target
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-blue-400 uppercase">
            <span>Year-End Projection</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-foreground">
            ${stats.projectedYearEndUsd.toLocaleString()}
          </div>
          <p className="text-[11px] text-muted-foreground">Estimated annual run-rate</p>
        </div>
      </div>

      {/* Log Income Form */}
      <form
        onSubmit={handleLogIncome}
        className="p-4 rounded-2xl border border-border bg-card/60 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div className="space-y-1">
          <label className="text-xs font-semibold text-foreground">Amount (USD) *</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder="e.g. 500"
            required
            className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-foreground">Source</label>
          <input
            type="text"
            value={sourceInput}
            onChange={(e) => setSourceInput(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-foreground">Date</label>
          <input
            type="date"
            value={dateInput}
            onChange={(e) => setDateInput(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
          />
        </div>
        <button
          type="submit"
          className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Record Income (+10% Saved)</span>
        </button>
      </form>

      {/* Master Monthly Financial Breakdown Table */}
      <div className="rounded-2xl border border-border bg-card/40 overflow-x-auto">
        <div className="p-4 border-b border-border">
          <h3 className="text-sm font-bold text-foreground">
            2027 Monthly Financial Master Chart (Plan Convention vs Real Calendar)
          </h3>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px]">
            <tr>
              <th className="px-4 py-3">Month</th>
              <th className="px-4 py-3">Monthly Target</th>
              <th className="px-4 py-3">Weekly (÷4)</th>
              <th className="px-4 py-3">Daily Plan (÷30)</th>
              <th className="px-4 py-3">Cumulative Target</th>
              <th className="px-4 py-3">10% Savings Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {MONTHLY_INCOME_TARGETS.map((target, idx) => {
              const cumulativeTarget = MONTHLY_INCOME_TARGETS.slice(0, idx + 1).reduce(
                (a, b) => a + b,
                0
              );
              return (
                <tr key={MONTHS[idx]} className="hover:bg-muted/30">
                  <td className="px-4 py-2.5 font-bold text-foreground">{MONTHS[idx]} 2027</td>
                  <td className="px-4 py-2.5 font-mono text-indigo-300">${target.toLocaleString()}</td>
                  <td className="px-4 py-2.5 font-mono">${Math.round(target / 4).toLocaleString()}</td>
                  <td className="px-4 py-2.5 font-mono">${Math.round(target / 30).toLocaleString()}</td>
                  <td className="px-4 py-2.5 font-mono font-bold text-emerald-400">
                    ${cumulativeTarget.toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-amber-300">
                    ${Math.round(target * 0.1).toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Recent Income Entries */}
      <div className="rounded-2xl border border-border bg-card/40 overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="text-sm font-bold text-foreground">Logged Income Ledger</h3>
        </div>
        {loading ? (
          <div className="p-8 flex justify-center text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : entries.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            No income entries logged yet. Use the form above to log your first 2027 earnings.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {entries.map((entry) => (
              <div key={entry.id} className="p-3.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-foreground">{entry.source}</span>
                  <span className="text-muted-foreground ml-3">{entry.entry_date}</span>
                </div>
                <div className="flex items-center gap-4 font-mono">
                  <span className="text-emerald-400 font-bold">
                    +${Number(entry.amount_usd).toLocaleString()}
                  </span>
                  <span className="text-amber-400">
                    (Saved: ${Number(entry.savings_allocated_usd).toLocaleString()})
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
