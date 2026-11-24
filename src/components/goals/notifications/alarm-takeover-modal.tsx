"use client";

import React from "react";
import {
  BellRing,
  CheckCircle2,
  Play,
  VolumeX,
  FastForward,
} from "lucide-react";
import { ScheduledNotificationPayload } from "@/lib/goals/notifications/scheduler";

interface AlarmTakeoverModalProps {
  isOpen: boolean;
  occurrenceId: string;
  payload: ScheduledNotificationPayload;
  onStartTask: (id: string) => void;
  onCompleteTask: (id: string) => void;
  onSnoozeTask: (id: string) => void;
  onDismiss: () => void;
}

export function AlarmTakeoverModal({
  isOpen,
  occurrenceId,
  payload,
  onStartTask,
  onCompleteTask,
  onSnoozeTask,
  onDismiss,
}: AlarmTakeoverModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/90 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl border-2 border-rose-500/50 bg-gradient-to-b from-card via-card to-rose-950/20 p-6 md:p-8 shadow-2xl shadow-rose-950/40 text-center space-y-6">
        {/* Pulsing Alarm Icon */}
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-lg shadow-rose-500/30 animate-bounce">
          <BellRing className="w-10 h-10" />
        </div>

        {/* Title & Badge */}
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-xs font-black uppercase tracking-widest border border-rose-500/30">
            Strong Alarm • Action Required
          </span>
          <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white">
            {payload.title}
          </h2>
          <p className="text-sm text-rose-200/90 leading-relaxed max-w-sm mx-auto">
            {payload.body}
          </p>
        </div>

        {/* Action Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            onClick={() => {
              onStartTask(occurrenceId);
              onDismiss();
            }}
            className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-sm font-bold shadow-md shadow-indigo-900/30 transition flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4" />
            <span>Start Task Now</span>
          </button>

          <button
            onClick={() => {
              onCompleteTask(occurrenceId);
              onDismiss();
            }}
            className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-sm font-bold shadow-md shadow-emerald-900/30 transition flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Mark Completed</span>
          </button>

          <button
            onClick={() => {
              onSnoozeTask(occurrenceId);
              onDismiss();
            }}
            className="py-2.5 px-4 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition flex items-center justify-center gap-1.5"
          >
            <FastForward className="w-3.5 h-3.5 text-amber-400" />
            <span>Snooze (+10m)</span>
          </button>

          <button
            onClick={onDismiss}
            className="py-2.5 px-4 rounded-xl border border-rose-500/20 hover:bg-rose-500/10 text-xs font-semibold text-rose-400 transition flex items-center justify-center gap-1.5"
          >
            <VolumeX className="w-3.5 h-3.5" />
            <span>Silence & Dismiss</span>
          </button>
        </div>
      </div>
    </div>
  );
}
