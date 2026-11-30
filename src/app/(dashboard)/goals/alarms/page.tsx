"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Bell,
  Volume2,
  Mic,
  ArrowLeft,
  CheckCircle2,
  Play,
  Sliders,
  Send,
  Smartphone,
} from "lucide-react";
import { audioSynth } from "@/lib/goals/audio/synth";
import { speechEngine } from "@/lib/goals/audio/speech";
import { GoalsNav } from "@/components/goals/goals-nav";
import { scheduleExactNativeAlarm, getNativePlatform } from "@/lib/goals/native/capacitor-bridge";

export default function AlarmsReliabilityPage() {
  const [permission, setPermission] = useState<string>("default");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>("");
  const [pitch, setPitch] = useState<number>(1.0);
  const [rate, setRate] = useState<number>(1.0);
  const [testSpeechText, setTestSpeechText] = useState<string>(
    "Attention Emmanuel. It is now 10:00 AM. Time for Morning Prospecting Basic. Target: 2 prospects."
  );
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [stopAlarmFn, setStopAlarmFn] = useState<(() => void) | null>(null);

  // Remote Escalation & Native Bridge state
  const [escalationEmail, setEscalationEmail] = useState<string>("");
  const [telegramChatId, setTelegramChatId] = useState<string>("");
  const [escalationFeedback, setEscalationFeedback] = useState<string | null>(null);
  const [nativeStatus, setNativeStatus] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/goals/escalation")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.escalation) {
          setEscalationEmail(d.escalation.escalation_email || "");
          setTelegramChatId(d.escalation.telegram_chat_id || "");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    }

    const loadVoices = () => {
      const v = speechEngine.getVoices();
      setVoices(v);
      if (v.length > 0 && !selectedVoice) {
        const preferred = v.find((voice) => voice.lang.startsWith("en"));
        if (preferred) setSelectedVoice(preferred.name);
      }
    };

    loadVoices();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [selectedVoice]);

  const requestPermission = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      const res = await Notification.requestPermission();
      setPermission(res);
    }
  };

  const handleTestSpeech = async () => {
    setIsSpeaking(true);
    await speechEngine.speak(testSpeechText, {
      pitch,
      rate,
      voiceName: selectedVoice,
    });
    setIsSpeaking(false);
  };

  const handleTestUrgent = () => {
    if (stopAlarmFn) {
      stopAlarmFn();
      setStopAlarmFn(null);
    } else {
      const stop = audioSynth.playAlarmUrgent();
      setStopAlarmFn(() => stop);
    }
  };

  return (
    <div className="flex-1 p-4 md:p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in duration-150">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <Link
            href="/goals"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-2 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Goals Command Center</span>
          </Link>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground flex items-center gap-2">
            <Bell className="w-7 h-7 text-indigo-400" />
            <span>Alarms & Voice Reliability Diagnostics</span>
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
            Test and calibrate your Web Audio synthesized chimes, voice-overs, and push notification readiness.
          </p>
        </div>

        <Link
          href="/goals"
          className="px-4 py-2 rounded-xl bg-card border border-border hover:bg-muted text-xs font-semibold text-foreground transition self-start sm:self-center"
        >
          View Today Timetable
        </Link>
      </div>

      <GoalsNav />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 1. System Notification Permission */}
        <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-4">
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm uppercase tracking-wider">
            <Bell className="w-4 h-4" />
            <span>1. System Notifications</span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Permission Status:</span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${
                  permission === "granted"
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                    : permission === "denied"
                    ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                    : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                }`}
              >
                {permission}
              </span>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Enables background tab badges and system chime alerts when the window is minimized or unfocused.
            </p>
          </div>

          {permission !== "granted" ? (
            <button
              onClick={requestPermission}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-bold transition shadow-sm"
            >
              Request Notification Permission
            </button>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>System Notifications Active</span>
            </div>
          )}
        </div>

        {/* 2. Web Audio Synthesizer Test */}
        <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm uppercase tracking-wider">
            <Volume2 className="w-4 h-4" />
            <span>2. Web Audio Synthesizer</span>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            Pure in-browser harmonic synthesis with zero external MP3 dependencies. Guaranteed 0ms latency.
          </p>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => audioSynth.playChimeGentle()}
              className="py-2 px-3 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition text-center"
            >
              Pre-Alert Chime
            </button>

            <button
              onClick={() => audioSynth.playChimeStart()}
              className="py-2 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition text-center"
            >
              Start Chime (Triad)
            </button>

            <button
              onClick={() => audioSynth.playChimeNudge()}
              className="py-2 px-3 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition text-center"
            >
              Nudge (Double-Ping)
            </button>

            <button
              onClick={handleTestUrgent}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition text-center ${
                stopAlarmFn
                  ? "bg-rose-600 text-white animate-pulse"
                  : "bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30"
              }`}
            >
              {stopAlarmFn ? "Stop Urgent Alarm" : "Urgent Alarm"}
            </button>
          </div>
        </div>

        {/* 3. Text-to-Speech Engine */}
        <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-4">
          <div className="flex items-center gap-2 text-violet-400 font-bold text-sm uppercase tracking-wider">
            <Mic className="w-4 h-4" />
            <span>3. Voice-Over Announcements</span>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            Spoken announcements via Web Speech API whenever a block begins or an urgent alarm is triggered.
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={handleTestSpeech}
              disabled={isSpeaking}
              className="flex-1 py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isSpeaking ? "Speaking..." : "Test Voice-Over"}</span>
            </button>

            {isSpeaking && (
              <button
                onClick={() => speechEngine.stop()}
                className="p-2.5 rounded-xl border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs"
              >
                Stop
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Voice Customization Settings */}
      <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-foreground">Voice Customization & Test Message</h3>
          </div>
          <span className="text-xs text-muted-foreground">
            {voices.length} voices detected
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Voice selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Voice:</label>
            <select
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
            >
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          {/* Pitch */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-foreground">Pitch:</span>
              <span className="font-mono text-muted-foreground">{pitch}</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="1.5"
              step="0.1"
              value={pitch}
              onChange={(e) => setPitch(parseFloat(e.target.value))}
              className="w-full accent-indigo-500"
            />
          </div>

          {/* Rate */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-foreground">Speed Rate:</span>
              <span className="font-mono text-muted-foreground">{rate}x</span>
            </div>
            <input
              type="range"
              min="0.7"
              max="1.5"
              step="0.1"
              value={rate}
              onChange={(e) => setRate(parseFloat(e.target.value))}
              className="w-full accent-indigo-500"
            />
          </div>
        </div>

        {/* Text Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">Spoken Text Phrase:</label>
          <textarea
            value={testSpeechText}
            onChange={(e) => setTestSpeechText(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
        </div>
      </div>

      {/* Remote Escalation Channels & Native Capacitor Bridge */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-4">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-sm uppercase tracking-wider">
            <Send className="w-4 h-4" />
            <span>4. Remote Escalation (+45m Email / +60m Telegram)</span>
          </div>
          <p className="text-xs text-muted-foreground">
            When a Strong Alarm is ignored for 45 minutes, an urgent email fires via Resend. At 60 minutes, a direct Telegram Bot alert fires.
          </p>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Escalation Email (+45m)</label>
              <input
                type="email"
                value={escalationEmail}
                onChange={(e) => setEscalationEmail(e.target.value)}
                placeholder="emmanuelcareer96@gmail.com"
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Telegram Chat ID (+60m)</label>
              <input
                type="text"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="e.g. 123456789"
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={async () => {
                  const res = await fetch("/api/goals/escalation", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "save_settings",
                      escalation_email: escalationEmail,
                      telegram_chat_id: telegramChatId,
                    }),
                  });
                  setEscalationFeedback(res.ok ? "Settings saved!" : "Failed to save.");
                }}
                className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
              >
                Save Contacts
              </button>
              <button
                onClick={async () => {
                  const res = await fetch("/api/goals/escalation", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "test_email", escalation_email: escalationEmail }),
                  });
                  const j = await res.json();
                  setEscalationFeedback(
                    j.result?.simulated
                      ? "Email simulation logged (set RESEND_API_KEY for live send)."
                      : j.success
                      ? "Live Resend escalation email dispatched!"
                      : `Email failed: ${j.result?.errorMessage}`
                  );
                }}
                className="px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold"
              >
                Test +45m Email
              </button>
              <button
                onClick={async () => {
                  const res = await fetch("/api/goals/escalation", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "test_telegram", telegram_chat_id: telegramChatId }),
                  });
                  const j = await res.json();
                  setEscalationFeedback(
                    j.result?.simulated
                      ? "Telegram simulation logged (set TELEGRAM_BOT_TOKEN for live send)."
                      : j.success
                      ? "Live Telegram alert delivered!"
                      : `Telegram failed: ${j.result?.errorMessage}`
                  );
                }}
                className="px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold"
              >
                Test +60m Telegram
              </button>
            </div>

            {escalationFeedback && (
              <p className="text-xs font-medium text-emerald-400">{escalationFeedback}</p>
            )}
          </div>
        </div>

        {/* Native Capacitor Exact Alarm Bridge */}
        <div className="p-6 rounded-2xl border border-border bg-card/40 space-y-4">
          <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm uppercase tracking-wider">
            <Smartphone className="w-4 h-4" />
            <span>5. Native Capacitor Exact Alarm Bridge</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            When packaged via <code className="text-foreground">capacitor.config.ts</code> for Android/iOS, alarms schedule directly on the OS alarm manager (<code className="text-foreground">SCHEDULE_EXACT_ALARM</code>) so they wake the device even when the app is closed.
          </p>
          <div className="p-3 rounded-xl bg-background/60 border border-border text-xs">
            Detected Runtime:{" "}
            <strong className="text-cyan-400 uppercase">{getNativePlatform()}</strong>
          </div>
          <button
            onClick={async () => {
              const res = await scheduleExactNativeAlarm({
                title: "Morning Prayer (Exact Alarm Test)",
                body: "Testing Capacitor exact alarm bridge.",
                triggerAtIso: new Date(Date.now() + 5000).toISOString(),
              });
              setNativeStatus(res.message);
            }}
            className="px-4 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/30 text-cyan-300 text-xs font-bold"
          >
            Check Native Alarm Bridge
          </button>
          {nativeStatus && (
            <p className="text-xs text-muted-foreground">{nativeStatus}</p>
          )}
        </div>
      </div>
    </div>
  );
}
