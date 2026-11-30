import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  determineEscalationTier,
  dispatchEmailEscalation,
  dispatchTelegramEscalation,
} from "@/lib/goals/notifications/escalation";
import {
  getNativePlatform,
  scheduleExactNativeAlarm,
} from "@/lib/goals/native/capacitor-bridge";

describe("Remote Escalation & Native Capacitor Bridge (Milestone 8)", () => {
  const originalResend = process.env.RESEND_API_KEY;
  const originalTg = process.env.TELEGRAM_BOT_TOKEN;

  beforeEach(() => {
    delete process.env.RESEND_API_KEY;
    delete process.env.TELEGRAM_BOT_TOKEN;
  });

  afterEach(() => {
    if (originalResend) process.env.RESEND_API_KEY = originalResend;
    if (originalTg) process.env.TELEGRAM_BOT_TOKEN = originalTg;
  });

  it("selects the exact escalation channel by minutes overdue", () => {
    expect(determineEscalationTier(30)).toBeNull();
    expect(determineEscalationTier(44)).toBeNull();
    expect(determineEscalationTier(45)).toBe("email");
    expect(determineEscalationTier(59)).toBe("email");
    expect(determineEscalationTier(60)).toBe("telegram");
    expect(determineEscalationTier(89)).toBe("telegram");
    expect(determineEscalationTier(90)).toBe("sms_whatsapp");
  });

  it("simulates +45m email escalation cleanly when RESEND_API_KEY is unset", async () => {
    const res = await dispatchEmailEscalation({
      toEmail: "tester@example.com",
      taskTitle: "Morning Prayer",
      minutesLate: 45,
    });
    expect(res.channel).toBe("email");
    expect(res.delivered).toBe(true);
    expect(res.simulated).toBe(true);
  });

  it("simulates +60m Telegram escalation cleanly when TELEGRAM_BOT_TOKEN is unset", async () => {
    const res = await dispatchTelegramEscalation({
      chatId: "123456",
      taskTitle: "Morning Prospecting Basic",
      minutesLate: 60,
    });
    expect(res.channel).toBe("telegram");
    expect(res.delivered).toBe(true);
    expect(res.simulated).toBe(true);
  });

  it("falls back to web_fallback on Capacitor bridge when running in Node/Browser", async () => {
    expect(getNativePlatform()).toBe("web");
    const res = await scheduleExactNativeAlarm({
      title: "Test Alarm",
      body: "Test",
      triggerAtIso: new Date().toISOString(),
    });
    expect(res.platform).toBe("web");
    expect(res.mode).toBe("web_fallback");
    expect(res.scheduled).toBe(false);
  });
});
