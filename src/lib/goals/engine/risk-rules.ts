export interface WeeklyPacingResult {
  isBehind: boolean;
  weeklyTarget: number;
  actualCompleted: number;
  expectedPace: number;
  shortfall: number;
  remainingDaysInWeek: number;
  recommendedDailyTarget: number;
  percentBoost: number;
}

/**
 * Risk Rule 1: +20% Prospecting Catch-Up Rule
 * If pacing falls behind schedule (< 80% of expected progress by mid-week),
 * add a 20% multiplier to the remaining days' daily prospecting targets.
 */
export function evaluateProspectingWeeklyPacing(
  weeklyTarget: number,
  actualCompleted: number,
  dayOfWeek: number // 0=Sun, 1=Mon, ..., 6=Sat
): WeeklyPacingResult {
  // Map day of week to 1-based week index (Monday = 1, ..., Sunday = 7)
  const currentWeekDay = dayOfWeek === 0 ? 7 : dayOfWeek;
  const remainingDays = Math.max(1, 7 - currentWeekDay + 1);

  // Expected progress at current day of week:
  const expectedPace = (weeklyTarget / 7) * currentWeekDay;
  const shortfall = Math.max(0, expectedPace - actualCompleted);

  // Trigger rule if mid-week (Wednesday onwards = day 3+) and actual is < 80% of expected pace
  const isBehind = currentWeekDay >= 3 && actualCompleted < expectedPace * 0.8;

  let recommendedDailyTarget = (weeklyTarget - actualCompleted) / remainingDays;
  let percentBoost = 0;

  if (isBehind) {
    percentBoost = 20;
    // Add 20% catchup acceleration
    recommendedDailyTarget = Math.ceil(recommendedDailyTarget * 1.2);
  } else {
    recommendedDailyTarget = Math.ceil(recommendedDailyTarget);
  }

  return {
    isBehind,
    weeklyTarget,
    actualCompleted,
    expectedPace: Math.round(expectedPace),
    shortfall: Math.round(shortfall),
    remainingDaysInWeek: remainingDays,
    recommendedDailyTarget: Math.max(1, recommendedDailyTarget),
    percentBoost,
  };
}

export interface BurnoutRiskResult {
  triggered: boolean;
  consecutiveExhaustiveDays: number;
  averageHours: number;
  warningMessage?: string;
}

/**
 * Risk Rule 2: Burnout Recovery Protocol
 * If user logs >= 14 hours/day for 3 consecutive days, trigger recovery protocol.
 */
export function evaluateBurnoutRisk(dailyLoggedHours: number[]): BurnoutRiskResult {
  if (!dailyLoggedHours || dailyLoggedHours.length < 3) {
    return { triggered: false, consecutiveExhaustiveDays: 0, averageHours: 0 };
  }

  // Look at last 3 days
  const recent3 = dailyLoggedHours.slice(-3);
  const consecutiveExhaustiveDays = recent3.filter((h) => h >= 14).length;
  const averageHours = Math.round((recent3.reduce((a, b) => a + b, 0) / 3) * 10) / 10;

  if (consecutiveExhaustiveDays >= 3) {
    return {
      triggered: true,
      consecutiveExhaustiveDays,
      averageHours,
      warningMessage: `Burnout Protocol Activated: You have averaged ${averageHours} hrs/day for 3 consecutive days. Your 6.5-hr sleep window and 1-hr walk are now locked as non-negotiable health priorities.`,
    };
  }

  return {
    triggered: false,
    consecutiveExhaustiveDays,
    averageHours,
  };
}

export interface LaggingTeamResult {
  isLagging: boolean;
  daysSinceLastActivity: number;
  alertNeeded: boolean;
}

/**
 * Risk Rule 3: Lagging Team Inactivity Rule
 * Flag team as lagging if no new downlines or contact in 30+ days.
 */
export function evaluateLaggingTeam(
  lastActivityDateIso: string,
  nowIso: string = new Date().toISOString()
): LaggingTeamResult {
  const lastMs = new Date(lastActivityDateIso).getTime();
  const nowMs = new Date(nowIso).getTime();
  const diffDays = Math.floor((nowMs - lastMs) / (1000 * 60 * 60 * 24));

  const isLagging = diffDays >= 30;
  return {
    isLagging,
    daysSinceLastActivity: diffDays,
    alertNeeded: isLagging,
  };
}
