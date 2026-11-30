/**
 * Native Capacitor Bridge for Exact Offline Alarms (Android SCHEDULE_EXACT_ALARM / iOS UNNotification).
 * Gracefully falls back to web_fallback when running inside a standard browser or PWA.
 */

export interface NativeAlarmScheduleResult {
  platform: "android" | "ios" | "web";
  mode: "native_exact_alarm" | "web_fallback";
  scheduled: boolean;
  alarmId?: number;
  message: string;
}

function getCapacitorGlobal(): any {
  if (typeof window === "undefined") return null;
  return (window as any).Capacitor || null;
}

export function getNativePlatform(): "android" | "ios" | "web" {
  const cap = getCapacitorGlobal();
  if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) {
    return "web";
  }
  const plat = typeof cap.getPlatform === "function" ? cap.getPlatform() : "android";
  return plat === "ios" ? "ios" : "android";
}

/**
 * Schedules an exact device-level alarm via Capacitor LocalNotifications when running natively,
 * or reports web_fallback when running in a browser tab.
 */
export async function scheduleExactNativeAlarm(params: {
  title: string;
  body: string;
  triggerAtIso: string;
  numericId?: number;
}): Promise<NativeAlarmScheduleResult> {
  const platform = getNativePlatform();
  const cap = getCapacitorGlobal();

  if (platform === "web" || !cap?.Plugins?.LocalNotifications) {
    return {
      platform: "web",
      mode: "web_fallback",
      scheduled: false,
      message:
        "Running in Browser/PWA mode. Using Web Audio + Speech Synthesis + Web Push fallback.",
    };
  }

  try {
    const alarmId = params.numericId ?? Math.floor(Math.random() * 100000);
    await cap.Plugins.LocalNotifications.schedule({
      notifications: [
        {
          id: alarmId,
          title: params.title,
          body: params.body,
          schedule: {
            at: new Date(params.triggerAtIso),
            allowWhileIdle: true,
          },
          sound: "alarm_urgent.wav",
          actionTypeId: "GOAL_ALARM",
        },
      ],
    });

    return {
      platform,
      mode: "native_exact_alarm",
      scheduled: true,
      alarmId,
      message: `Exact native alarm #${alarmId} scheduled on ${platform}.`,
    };
  } catch (error: any) {
    return {
      platform,
      mode: "web_fallback",
      scheduled: false,
      message: `Native scheduling failed (${error?.message || "unknown"}); using web fallback.`,
    };
  }
}
