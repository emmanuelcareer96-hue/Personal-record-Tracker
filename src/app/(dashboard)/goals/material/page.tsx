"use client";

import React, { useState, useEffect, useCallback } from "react";
import { GoalsNav } from "@/components/goals/goals-nav";
import {
  Gift,
  CalendarHeart,
  Plus,
  CheckCircle2,
  Circle,
  Loader2,
} from "lucide-react";
import { EMMANUEL_2027_TEMPLATE } from "@/lib/goals/templates/emmanuel-2027";

interface EventTask {
  id: string;
  title: string;
  due_date: string | null;
  status: "pending" | "in_progress" | "done";
}

interface MaterialGoalItem {
  id: string;
  title: string;
  target_month: string;
  estimated_budget_usd: number;
  saved_amount_usd: number;
  status: string;
}

export default function MaterialAndEventPage() {
  const [materialItems, setMaterialItems] = useState<MaterialGoalItem[]>([]);
  const [eventTasks, setEventTasks] = useState<EventTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDue, setNewTaskDue] = useState("2027-11-15");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, eRes] = await Promise.all([
        fetch("/api/goals/domain?entity=material_goals"),
        fetch("/api/goals/domain?entity=event_tasks"),
      ]);
      if (mRes.ok) {
        const mData = await mRes.json();
        setMaterialItems(mData.items || []);
      }
      if (eRes.ok) {
        const eData = await eRes.json();
        setEventTasks(eData.items || []);
      }
    } catch (e) {
      console.warn("Error loading material/event data:", e);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSeedMaterialGoals = async () => {
    for (const g of EMMANUEL_2027_TEMPLATE.materialGoals) {
      await fetch("/api/goals/domain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "material_goals",
          payload: {
            title: g.item,
            target_month: g.month,
            target_date: g.targetDate,
            estimated_budget_usd: g.estimatedBudget || 500,
            saved_amount_usd: 0,
            status: "planned",
            notes: g.notes,
          },
        }),
      });
    }
    loadData();
  };

  const handleMarkPurchased = async (item: MaterialGoalItem) => {
    await fetch("/api/goals/domain", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "material_goals",
        id: item.id,
        updates: {
          status: item.status === "purchased" ? "saving" : "purchased",
          saved_amount_usd: item.estimated_budget_usd,
        },
      }),
    });
    loadData();
  };

  const handleAddEventTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const res = await fetch("/api/goals/domain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "event_tasks",
        payload: {
          event_name: EMMANUEL_2027_TEMPLATE.eventPlan.theme,
          title: newTaskTitle.trim(),
          due_date: newTaskDue,
          status: "pending",
        },
      }),
    });
    if (res.ok) {
      setNewTaskTitle("");
      loadData();
    }
  };

  const handleToggleEventTask = async (task: EventTask) => {
    const nextStatus = task.status === "done" ? "pending" : "done";
    setEventTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
    );
    await fetch("/api/goals/domain", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "event_tasks",
        id: task.id,
        updates: { status: nextStatus },
      }),
    });
  };

  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
          Material Goals & Youth Impact Event
        </h1>
        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
          8 Tangible Material Milestones • Office Opening (Aug) • &quot;Shaping the Future of Young Minds&quot; (Nov)
        </p>
      </div>

      <GoalsNav />

      {/* Section 1: Material Goals */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Gift className="w-4 h-4 text-amber-400" />
            <span>2027 Material Goals</span>
          </h3>
          {materialItems.length === 0 && !loading && (
            <button
              onClick={handleSeedMaterialGoals}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
            >
              Initialize 8 Master Chart Items
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-8 flex justify-center text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : materialItems.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {EMMANUEL_2027_TEMPLATE.materialGoals.map((g) => (
              <div
                key={g.targetDate + g.item}
                className="p-4 rounded-2xl border border-border bg-card/50 space-y-1.5"
              >
                <span className="text-[11px] font-bold text-amber-400 uppercase">
                  {g.month} 2027
                </span>
                <h4 className="text-sm font-bold text-foreground">{g.item}</h4>
                <p className="text-xs text-muted-foreground">{g.notes}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {materialItems.map((item) => {
              const isPurchased = item.status === "purchased";
              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl border space-y-3 flex flex-col justify-between ${
                    isPurchased
                      ? "border-emerald-500/30 bg-emerald-500/10"
                      : "border-border bg-card/60"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-amber-400 uppercase">
                        {item.target_month}
                      </span>
                      <span className="text-xs font-mono text-muted-foreground">
                        ${Number(item.estimated_budget_usd).toLocaleString()}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-foreground mt-1">{item.title}</h4>
                  </div>

                  <button
                    onClick={() => handleMarkPurchased(item)}
                    className={`w-full py-1.5 rounded-xl text-xs font-bold transition ${
                      isPurchased
                        ? "bg-emerald-600 text-white"
                        : "border border-border bg-background hover:bg-muted text-foreground"
                    }`}
                  >
                    {isPurchased ? "✓ Acquired" : "Mark Acquired"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: November 2027 Event Planner */}
      <div className="space-y-4 pt-6 border-t border-border">
        <div className="p-5 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 uppercase">
            <CalendarHeart className="w-4 h-4" />
            <span>Flagship Event • November 2027</span>
          </div>
          <h3 className="text-xl font-black text-foreground">
            &quot;{EMMANUEL_2027_TEMPLATE.eventPlan.theme}&quot;
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 pt-2">
            {EMMANUEL_2027_TEMPLATE.eventPlan.timeline.map((step) => (
              <div
                key={step.date}
                className="p-2.5 rounded-xl bg-background/70 border border-border text-xs"
              >
                <div className="font-mono font-bold text-indigo-400">{step.date}</div>
                <div className="text-foreground mt-0.5">{step.milestone}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Custom Event Checklist */}
        <form
          onSubmit={handleAddEventTask}
          className="p-4 rounded-2xl border border-border bg-card/60 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Add event preparation task (e.g. Confirm venue deposit)..."
            required
            className="flex-1 px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
          />
          <input
            type="date"
            value={newTaskDue}
            onChange={(e) => setNewTaskDue(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </button>
        </form>

        <div className="rounded-2xl border border-border bg-card/40 divide-y divide-border">
          {eventTasks.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Add custom logistics tasks above for &quot;Shaping the Future of Young Minds&quot;.
            </div>
          ) : (
            eventTasks.map((task) => (
              <button
                key={task.id}
                onClick={() => handleToggleEventTask(task)}
                className="w-full p-3.5 flex items-center justify-between text-left hover:bg-muted/30 transition"
              >
                <div className="flex items-center gap-3">
                  {task.status === "done" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-muted-foreground shrink-0" />
                  )}
                  <span
                    className={`text-xs font-semibold ${
                      task.status === "done"
                        ? "line-through text-muted-foreground"
                        : "text-foreground"
                    }`}
                  >
                    {task.title}
                  </span>
                </div>
                {task.due_date && (
                  <span className="text-[11px] font-mono text-muted-foreground">
                    Due {task.due_date}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
