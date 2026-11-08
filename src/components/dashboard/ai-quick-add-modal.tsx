"use client";

import * as React from "react";
import { useState } from "react";
import { Sparkles, Loader2, CheckCircle2, AlertCircle, Trash2, Clock, DollarSign, Activity, CheckSquare, BookOpen } from "lucide-react";
import { ParsedQuickRecord } from "@/lib/ai/quick-add-parser";

interface Props {
  currentWorkspaceId?: string | null;
  onSuccess?: () => void;
}

export function AiQuickAddModal({ currentWorkspaceId, onSuccess }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [parsedRecords, setParsedRecords] = useState<ParsedQuickRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleParse = async () => {
    if (!input.trim()) return;
    setIsParsing(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/ai/parse-records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: input.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to parse text");
      }

      setParsedRecords(data.records || []);
      if ((data.records || []).length === 0) {
        setError("Could not parse any records. Try phrasing like: 'Spent $15 on lunch, 45 min run, worked 2h on project'");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setIsParsing(false);
    }
  };

  const handleRemoveRecord = (index: number) => {
    setParsedRecords((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveAll = async () => {
    if (parsedRecords.length === 0) return;
    setIsSaving(true);
    setError(null);

    try {
      const payload = {
        records: parsedRecords.map((r) => ({
          type: r.type,
          occurred_at: r.occurred_at,
          title: r.title,
          numeric_value: r.numeric_value,
          unit: r.unit,
          category_name: r.category_name,
          workspace_id: currentWorkspaceId || null,
        })),
      };

      const res = await fetch("/api/ai/save-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save records");
      }

      setSuccessMsg(`Successfully saved ${data.count} record(s)!`);
      setInput("");
      setParsedRecords([]);

      setTimeout(() => {
        setIsOpen(false);
        setSuccessMsg(null);
        if (onSuccess) onSuccess();
        window.location.reload();
      }, 1200);
    } catch (err: any) {
      setError(err.message || "Failed to save parsed records");
    } finally {
      setIsSaving(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "money":
        return <DollarSign className="w-4 h-4 text-emerald-500" />;
      case "time":
        return <Clock className="w-4 h-4 text-blue-500" />;
      case "habit":
        return <Activity className="w-4 h-4 text-orange-500" />;
      case "task":
        return <CheckSquare className="w-4 h-4 text-purple-500" />;
      default:
        return <BookOpen className="w-4 h-4 text-zinc-500" />;
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-sm transition-all"
        title="Quick-add multiple records using natural language"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
        <span>AI Quick-Add</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-zinc-100">AI Natural Language Quick-Add</h3>
                  <p className="text-xs text-zinc-400">Type or paste multiple activities in one sentence</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-zinc-400 hover:text-zinc-200 text-xl font-bold p-1 leading-none"
              >
                &times;
              </button>
            </div>

            {/* Input area */}
            <div className="space-y-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g. Worked 2.5h on redesign, spent $14.50 on lunch, ran 5km, finished sprint review"
                rows={3}
                className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all resize-none"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleParse();
                  }
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5 flex-wrap">
                  {[
                    "Worked 3h on API, spent $12 on lunch",
                    "Ran 5km in 30 mins, 20 pushups",
                    "Yesterday spent $45 on groceries",
                  ].map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => setInput(example)}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-800/80 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-300 transition-colors"
                    >
                      {example}
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleParse}
                  disabled={isParsing || !input.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium rounded-lg shadow transition-all ml-auto"
                >
                  {isParsing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Parsing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>Parse Records</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Status alerts */}
            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2 text-rose-400 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2 text-emerald-400 text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Parsed records preview */}
            {parsedRecords.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Detected Records ({parsedRecords.length})
                  </h4>
                  <span className="text-[11px] text-zinc-500">Review and verify before saving</span>
                </div>

                <div className="space-y-2">
                  {parsedRecords.map((rec, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-xs gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="p-1.5 bg-zinc-900 border border-zinc-800 rounded-lg">
                          {getTypeIcon(rec.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-zinc-200 truncate">{rec.title}</p>
                          <div className="flex items-center gap-2 text-[11px] text-zinc-400 mt-0.5">
                            <span className="capitalize px-1.5 py-0.5 bg-zinc-900 rounded border border-zinc-800 text-zinc-300">
                              {rec.type}
                            </span>
                            {rec.numeric_value !== null && (
                              <span className="text-emerald-400 font-mono">
                                {rec.unit === "$" || rec.unit === "€" || rec.unit === "£" ? rec.unit : ""}
                                {rec.numeric_value} {rec.unit && !["$", "€", "£"].includes(rec.unit) ? rec.unit : ""}
                              </span>
                            )}
                            {rec.category_name && (
                              <span className="text-zinc-500">#{rec.category_name}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleRemoveRecord(idx)}
                        className="text-zinc-500 hover:text-rose-400 p-1.5 transition-colors"
                        title="Remove record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Save button */}
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setParsedRecords([]);
                      setInput("");
                    }}
                    className="px-3 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
                  >
                    Clear All
                  </button>
                  <button
                    onClick={handleSaveAll}
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-lg shadow-emerald-900/20 transition-all"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving Records...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Save All {parsedRecords.length} Records</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
