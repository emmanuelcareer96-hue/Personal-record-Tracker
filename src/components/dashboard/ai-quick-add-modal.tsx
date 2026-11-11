"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Clock,
  DollarSign,
  Activity,
  CheckSquare,
  BookOpen,
  X,
} from "lucide-react";
import { ParsedQuickRecord } from "@/lib/ai/quick-add-parser";
import { useToast } from "@/components/ui/toast";

interface Props {
  currentWorkspaceId?: string | null;
  onSuccess?: () => void;
}

export function AiQuickAddModal({ currentWorkspaceId, onSuccess }: Props) {
  const { addToast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [input, setInput] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [parsedRecords, setParsedRecords] = useState<ParsedQuickRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Listen for global open event
  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener("openAiQuickAdd", handleOpen);
    return () => window.removeEventListener("openAiQuickAdd", handleOpen);
  }, []);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isSaving) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSaving]);

  const handleParse = async () => {
    if (!input.trim() || isParsing) return;
    setIsParsing(true);
    setError(null);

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

      const records = data.records || [];
      setParsedRecords(records);

      if (records.length === 0) {
        setError(
          "Could not detect any activities. Try phrases like: 'Spent $15 on lunch, 45 min run, worked 2h on project'"
        );
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred while parsing");
    } finally {
      setIsParsing(false);
    }
  };

  const handleRemoveRecord = (index: number) => {
    setParsedRecords((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveAll = async () => {
    if (parsedRecords.length === 0 || isSaving) return;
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

      addToast({
        type: "success",
        title: "Records Saved",
        message: `Successfully created ${data.count} record(s)!`,
      });

      // Clear state and close
      setInput("");
      setParsedRecords([]);
      setIsOpen(false);

      if (onSuccess) onSuccess();

      // Dispatch event to refresh views immediately
      window.dispatchEvent(new CustomEvent("recordCreated"));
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

  const modalContent = isOpen ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      {/* Click backdrop to close */}
      <div
        className="fixed inset-0 -z-10"
        onClick={() => !isSaving && setIsOpen(false)}
      />

      <div className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl text-foreground flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-purple-500/20 to-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/20">
              <Sparkles className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                AI Natural Language Quick-Add
              </h3>
              <p className="text-xs text-muted-foreground">
                Type or speak multiple activities in a single phrase
              </p>
            </div>
          </div>
          <button
            onClick={() => !isSaving && setIsOpen(false)}
            disabled={isSaving}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Input Area */}
          <div className="space-y-3">
            <label className="text-xs font-medium text-foreground flex items-center justify-between">
              <span>What did you do today?</span>
              <span className="text-[11px] text-muted-foreground">
                Press Enter to parse
              </span>
            </label>
            <textarea
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Worked 2.5h on project, spent $14.50 on lunch, ran 5km, finished sprint review"
              rows={3}
              className="w-full px-4 py-3 bg-background border border-input rounded-xl text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none shadow-xs"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleParse();
                }
              }}
            />

            {/* Quick Example Chips */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex gap-1.5 flex-wrap">
                {[
                  "Worked 3h on API, spent $12 on lunch",
                  "Ran 5km in 30 mins, 20 pushups",
                  "Yesterday spent $45 on groceries, read 30 mins",
                ].map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => {
                      setInput(example);
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50 transition-colors cursor-pointer"
                  >
                    {example}
                  </button>
                ))}
              </div>

              <button
                onClick={handleParse}
                disabled={isParsing || !input.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground text-xs font-semibold rounded-lg shadow-sm transition-all ml-auto cursor-pointer"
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

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-xl flex items-center gap-2 text-destructive text-xs animate-in fade-in-50">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Parsed Records Preview */}
          {parsedRecords.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  Detected Records ({parsedRecords.length})
                </h4>
                <span className="text-[11px] text-muted-foreground">
                  Review and save to your tracker
                </span>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {parsedRecords.map((rec, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 bg-muted/30 border border-border rounded-xl text-xs gap-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="p-1.5 bg-background border border-border rounded-lg shadow-2xs">
                        {getTypeIcon(rec.type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground truncate">
                          {rec.title}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                          <span className="capitalize px-1.5 py-0.5 bg-background rounded border border-border font-medium text-foreground">
                            {rec.type}
                          </span>
                          {rec.numeric_value !== null && (
                            <span className="text-emerald-500 font-mono font-medium">
                              {rec.unit === "$" || rec.unit === "€" || rec.unit === "£" ? rec.unit : ""}
                              {rec.numeric_value}{" "}
                              {rec.unit && !["$", "€", "£"].includes(rec.unit) ? rec.unit : ""}
                            </span>
                          )}
                          {rec.category_name && (
                            <span className="text-muted-foreground">#{rec.category_name}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleRemoveRecord(idx)}
                      disabled={isSaving}
                      className="text-muted-foreground hover:text-destructive p-1.5 transition-colors cursor-pointer rounded-md hover:bg-muted"
                      title="Remove record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {parsedRecords.length > 0 && (
          <div className="px-6 py-3.5 border-t border-border bg-muted/20 flex items-center justify-between gap-3">
            <button
              onClick={() => {
                setParsedRecords([]);
                setInput("");
              }}
              disabled={isSaving}
              className="px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Discard All
            </button>
            <button
              onClick={handleSaveAll}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-md transition-all cursor-pointer"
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
        )}
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-xs transition-all cursor-pointer active:scale-95"
        title="Quick-add multiple records using natural language"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
        <span className="hidden sm:inline">AI Quick-Add</span>
        <span className="sm:hidden">AI</span>
      </button>

      {mounted && typeof document !== "undefined" && createPortal(modalContent, document.body)}
    </>
  );
}
