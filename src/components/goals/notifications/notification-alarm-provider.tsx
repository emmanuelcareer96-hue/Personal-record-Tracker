"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { audioSynth } from "@/lib/goals/audio/synth";
import { speechEngine } from "@/lib/goals/audio/speech";
import { AlarmTakeoverModal } from "./alarm-takeover-modal";
import { ScheduledNotificationPayload } from "@/lib/goals/notifications/scheduler";

interface ActiveAlarmState {
  occurrenceId: string;
  payload: ScheduledNotificationPayload;
}

interface NotificationAlarmContextType {
  testChime: (type: "gentle" | "start" | "nudge" | "urgent") => void;
  testSpeech: (text: string) => void;
  triggerManualAlarm: (occurrenceId: string, payload: ScheduledNotificationPayload) => void;
}

const NotificationAlarmContext = createContext<NotificationAlarmContextType | null>(null);

export function useNotificationAlarms() {
  const ctx = useContext(NotificationAlarmContext);
  if (!ctx) {
    throw new Error("useNotificationAlarms must be used within NotificationAlarmProvider");
  }
  return ctx;
}

interface NotificationAlarmProviderProps {
  children: React.ReactNode;
  onTaskStart?: (occurrenceId: string) => void;
  onTaskComplete?: (occurrenceId: string) => void;
  onTaskSnooze?: (occurrenceId: string) => void;
}

export function NotificationAlarmProvider({
  children,
  onTaskStart,
  onTaskComplete,
  onTaskSnooze,
}: NotificationAlarmProviderProps) {
  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarmState | null>(null);

  const testChime = (type: "gentle" | "start" | "nudge" | "urgent") => {
    switch (type) {
      case "gentle":
        audioSynth.playChimeGentle();
        break;
      case "start":
        audioSynth.playChimeStart();
        break;
      case "nudge":
        audioSynth.playChimeNudge();
        break;
      case "urgent":
        audioSynth.playAlarmUrgent();
        break;
    }
  };

  const testSpeech = (text: string) => {
    speechEngine.speak(text);
  };

  const triggerManualAlarm = useCallback(
    (occurrenceId: string, payload: ScheduledNotificationPayload) => {
      setActiveAlarm({ occurrenceId, payload });

      // Play audio and voice
      if (payload.soundType === "alarm_urgent") {
        audioSynth.playAlarmUrgent();
      } else if (payload.soundType === "chime_start") {
        audioSynth.playChimeStart();
      } else if (payload.soundType === "chime_nudge") {
        audioSynth.playChimeNudge();
      } else {
        audioSynth.playChimeGentle();
      }

      if (payload.voiceText) {
        speechEngine.speak(payload.voiceText);
      }
    },
    []
  );

  // Poll for upcoming notifications every 30 seconds if tab is active
  useEffect(() => {
    let isSubscribed = true;

    const checkNotifications = async () => {
      try {
        const res = await fetch("/api/goals/notifications");
        if (!res.ok) return;

        const data = await res.json();
        const pending = data.schedule || [];
        const now = Date.now();

        for (const item of pending) {
          const schedTime = new Date(item.scheduled_for).getTime();
          // If within 30 seconds of scheduled time
          if (Math.abs(schedTime - now) <= 35000 && isSubscribed) {
            triggerManualAlarm(item.occurrence_id || "global", item.payload);
            break;
          }
        }
      } catch (_e) {
        // Silently catch background network poll errors
      }
    };

    const interval = setInterval(checkNotifications, 30000);
    return () => {
      isSubscribed = false;
      clearInterval(interval);
    };
  }, [triggerManualAlarm]);

  return (
    <NotificationAlarmContext.Provider
      value={{ testChime, testSpeech, triggerManualAlarm }}
    >
      {children}

      {activeAlarm && (
        <AlarmTakeoverModal
          isOpen={!!activeAlarm}
          occurrenceId={activeAlarm.occurrenceId}
          payload={activeAlarm.payload}
          onStartTask={(id) => {
            onTaskStart?.(id);
            setActiveAlarm(null);
          }}
          onCompleteTask={(id) => {
            onTaskComplete?.(id);
            setActiveAlarm(null);
          }}
          onSnoozeTask={(id) => {
            onTaskSnooze?.(id);
            setActiveAlarm(null);
          }}
          onDismiss={() => {
            speechEngine.stop();
            setActiveAlarm(null);
          }}
        />
      )}
    </NotificationAlarmContext.Provider>
  );
}
