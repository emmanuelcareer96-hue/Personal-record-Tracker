/**
 * Pure domain calculation helpers for Business, Finance, Spiritual, Health, and Material trackers.
 */

export const ANNUAL_INCOME_TARGET_USD = 70500;
export const ANNUAL_SAVINGS_TARGET_USD = 7050; // 10% of 70,500
export const ANNUAL_PROSPECTS_TARGET = 2214;
export const ANNUAL_TEAMS_TARGET = 41;
export const DOWNLINES_PER_TEAM = 18;
export const ANNUAL_DOWNLINES_TARGET = ANNUAL_TEAMS_TARGET * DOWNLINES_PER_TEAM; // 738
export const TOTAL_BIBLE_CHAPTERS = 1189;
export const TOTAL_PRAYER_HOURS = 365;
export const TOTAL_BOOKS_TARGET = 4;

export const MONTHLY_INCOME_TARGETS = [
  2000, 2000, 2500, 4000, 4000, 4000, 5000, 7000, 10000, 10000, 10000, 10000,
];

export const MONTHLY_TEAM_ADDITIONS = [1, 1, 2, 3, 3, 3, 3, 4, 6, 5, 4, 6];

export const BIBLE_OLD_TESTAMENT_BOOKS = [
  { name: "Genesis", chapters: 50 },
  { name: "Exodus", chapters: 40 },
  { name: "Leviticus", chapters: 27 },
  { name: "Numbers", chapters: 36 },
  { name: "Deuteronomy", chapters: 34 },
  { name: "Joshua", chapters: 24 },
  { name: "Judges", chapters: 21 },
  { name: "Ruth", chapters: 4 },
  { name: "1 Samuel", chapters: 31 },
  { name: "2 Samuel", chapters: 24 },
  { name: "1 Kings", chapters: 22 },
  { name: "2 Kings", chapters: 25 },
  { name: "1 Chronicles", chapters: 29 },
  { name: "2 Chronicles", chapters: 36 },
  { name: "Ezra", chapters: 10 },
  { name: "Nehemiah", chapters: 13 },
  { name: "Esther", chapters: 10 },
  { name: "Job", chapters: 42 },
  { name: "Psalms", chapters: 150 },
  { name: "Proverbs", chapters: 31 },
  { name: "Ecclesiastes", chapters: 12 },
  { name: "Song of Solomon", chapters: 8 },
  { name: "Isaiah", chapters: 66 },
  { name: "Jeremiah", chapters: 52 },
  { name: "Lamentations", chapters: 5 },
  { name: "Ezekiel", chapters: 48 },
  { name: "Daniel", chapters: 12 },
  { name: "Hosea", chapters: 14 },
  { name: "Joel", chapters: 3 },
  { name: "Amos", chapters: 9 },
  { name: "Obadiah", chapters: 1 },
  { name: "Jonah", chapters: 4 },
  { name: "Micah", chapters: 7 },
  { name: "Nahum", chapters: 3 },
  { name: "Habakkuk", chapters: 3 },
  { name: "Zephaniah", chapters: 3 },
  { name: "Haggai", chapters: 2 },
  { name: "Zechariah", chapters: 14 },
  { name: "Malachi", chapters: 4 },
];

export const BIBLE_NEW_TESTAMENT_BOOKS = [
  { name: "Matthew", chapters: 28 },
  { name: "Mark", chapters: 16 },
  { name: "Luke", chapters: 24 },
  { name: "John", chapters: 21 },
  { name: "Acts", chapters: 28 },
  { name: "Romans", chapters: 16 },
  { name: "1 Corinthians", chapters: 16 },
  { name: "2 Corinthians", chapters: 13 },
  { name: "Galatians", chapters: 6 },
  { name: "Ephesians", chapters: 6 },
  { name: "Philippians", chapters: 4 },
  { name: "Colossians", chapters: 4 },
  { name: "1 Thessalonians", chapters: 5 },
  { name: "2 Thessalonians", chapters: 3 },
  { name: "1 Timothy", chapters: 6 },
  { name: "2 Timothy", chapters: 4 },
  { name: "Titus", chapters: 3 },
  { name: "Philemon", chapters: 1 },
  { name: "Hebrews", chapters: 13 },
  { name: "James", chapters: 5 },
  { name: "1 Peter", chapters: 5 },
  { name: "2 Peter", chapters: 3 },
  { name: "1 John", chapters: 5 },
  { name: "2 John", chapters: 1 },
  { name: "3 John", chapters: 1 },
  { name: "Jude", chapters: 1 },
  { name: "Revelation", chapters: 22 },
];

export interface IncomeStats {
  totalEarnedUsd: number;
  totalSavingsUsd: number;
  recommendedSavingsUsd: number;
  cumulativeTargetThroughMonth: number;
  varianceUsd: number;
  percentOfAnnualGoal: number;
  projectedYearEndUsd: number;
}

export function calculateIncomeStats(
  entries: Array<{ amount_usd: number; savings_allocated_usd?: number }>,
  currentMonthIndex: number = 1, // 1..12
  daysElapsedInYear: number = 30
): IncomeStats {
  const totalEarnedUsd = entries.reduce((sum, e) => sum + Number(e.amount_usd || 0), 0);
  const totalSavingsUsd = entries.reduce(
    (sum, e) => sum + Number(e.savings_allocated_usd ?? Number(e.amount_usd || 0) * 0.1),
    0
  );
  const recommendedSavingsUsd = Math.round(totalEarnedUsd * 0.1 * 100) / 100;

  const safeMonth = Math.min(12, Math.max(1, currentMonthIndex));
  const cumulativeTargetThroughMonth = MONTHLY_INCOME_TARGETS.slice(0, safeMonth).reduce(
    (a, b) => a + b,
    0
  );

  const varianceUsd = totalEarnedUsd - cumulativeTargetThroughMonth;
  const percentOfAnnualGoal = Math.round((totalEarnedUsd / ANNUAL_INCOME_TARGET_USD) * 1000) / 10;

  const safeDays = Math.max(1, daysElapsedInYear);
  const projectedYearEndUsd = Math.round((totalEarnedUsd / safeDays) * 365);

  return {
    totalEarnedUsd,
    totalSavingsUsd,
    recommendedSavingsUsd,
    cumulativeTargetThroughMonth,
    varianceUsd,
    percentOfAnnualGoal,
    projectedYearEndUsd,
  };
}

export interface BibleForecast {
  chaptersRead: number;
  chaptersRemaining: number;
  percentComplete: number;
  daysRemainingAtPace: number;
  projectedFinishDate: string;
}

export function calculateBibleForecast(
  chaptersRead: number,
  dailyChaptersRate: number = 4,
  fromDateStr: string = "2027-01-01"
): BibleForecast {
  const safeRead = Math.min(TOTAL_BIBLE_CHAPTERS, Math.max(0, chaptersRead));
  const chaptersRemaining = TOTAL_BIBLE_CHAPTERS - safeRead;
  const percentComplete = Math.round((safeRead / TOTAL_BIBLE_CHAPTERS) * 1000) / 10;
  const safeRate = Math.max(1, dailyChaptersRate);
  const daysRemainingAtPace = Math.ceil(chaptersRemaining / safeRate);

  const [y, m, d] = fromDateStr.split("-").map(Number);
  const finishDate = new Date(Date.UTC(y, m - 1, d + Math.max(0, daysRemainingAtPace - 1), 12, 0, 0));
  const projectedFinishDate = finishDate.toISOString().split("T")[0];

  return {
    chaptersRead: safeRead,
    chaptersRemaining,
    percentComplete,
    daysRemainingAtPace,
    projectedFinishDate,
  };
}

export interface TeamProgressStats {
  teamsBuilt: number;
  teamsRemainingToEmerald: number;
  totalDownlines: number;
  downlinesRemaining: number;
  percentTeamsComplete: number;
}

export function calculateTeamProgress(
  teams: Array<{ downlines_count?: number }>
): TeamProgressStats {
  const teamsBuilt = teams.length;
  const teamsRemainingToEmerald = Math.max(0, ANNUAL_TEAMS_TARGET - teamsBuilt);
  const totalDownlines = teams.reduce(
    (sum, t) => sum + Math.max(0, Number(t.downlines_count ?? DOWNLINES_PER_TEAM)),
    0
  );
  const downlinesRemaining = Math.max(0, ANNUAL_DOWNLINES_TARGET - totalDownlines);
  const percentTeamsComplete = Math.round((teamsBuilt / ANNUAL_TEAMS_TARGET) * 1000) / 10;

  return {
    teamsBuilt,
    teamsRemainingToEmerald,
    totalDownlines,
    downlinesRemaining,
    percentTeamsComplete,
  };
}
