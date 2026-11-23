"use client";

import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Wifi,
  WifiOff,
  CloudUpload,
  Calendar,
} from "lucide-react";
import { getLocalDateString } from "@/lib/goals/engine/dates";

interface HeaderClockProps {
  currentDate: string; // YYYY-MM-DD
  onDateChange: (newDate: string) => void;
  isOnline: boolean;
  pendingSyncCount: number;
}

export function HeaderClock({
  currentDate,
  onDateChange,
  isOnline,
  pendingSyncCount,
}: HeaderClockProps) {
  const [timeStr, setTimeStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formatted = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Lagos",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now);
      setTimeStr(formatted);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const changeDay = (deltaDays: number) => {
    const [y, m, d] = currentDate.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
    const nextDateStr = date.toISOString().split("T")[0];
    onDateChange(nextDateStr);
  };

  const todayStr = getLocalDateString();
  const isToday = currentDate === todayStr;

  // Format date display (e.g. "Monday, 4 January 2027")
  const dateDisplay = (() => {
    const [y, m, d] = currentDate.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Lagos",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  })();

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-card/70 backdrop-blur shadow-sm">
      {/* Date Navigation & Selector */}
      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-xl border border-border bg-background p-1 shadow-inner">
          <button
            onClick={() => changeDay(-1)}
            aria-label="Previous day"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDateChange(todayStr)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
              isToday
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            Today
          </button>
          <button
            onClick={() => changeDay(1)}
            aria-label="Next day"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-400" />
            <h2 className="text-base md:text-lg font-black tracking-tight text-foreground">
              {dateDisplay}
            </h2>
          </div>
          {!isToday && (
            <span className="text-[11px] font-medium text-amber-400">
              Viewing history / future schedule
            </span>
          )}
        </div>
      </div>

      {/* Live WAT Clock & Sync Status */}
      <div className="flex items-center gap-3">
        {/* Network & Outbox Sync Indicator */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-background text-xs font-medium">
          {isOnline ? (
            <span className="flex items-center gap-1 text-emerald-400">
              <Wifi className="w-3.5 h-3.5" />
              <span>Online</span>
            </span>
          ) : (
            <span className="flex items-center gap-1 text-amber-400">
              <WifiOff className="w-3.5 h-3.5" />
              <span>Offline Mode</span>
            </span>
          )}

          {pendingSyncCount > 0 && (
            <span className="ml-1 flex items-center gap-1 text-xs text-indigo-400 font-bold animate-pulse">
              <CloudUpload className="w-3 h-3" />
              <span>{pendingSyncCount} queued</span>
            </span>
          )}
        </div>

        {/* Live Lagos Clock */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-background shadow-inner">
          <Clock className="w-4 h-4 text-indigo-400 animate-pulse" />
          <div className="flex items-baseline gap-1 font-mono">
            <span className="text-base font-black text-foreground tracking-wider">
              {timeStr || "--:--:--"}
            </span>
            <span className="text-[10px] text-muted-foreground font-semibold">WAT</span>
          </div>
        </div>
      </div>
    </div>
  );
}
