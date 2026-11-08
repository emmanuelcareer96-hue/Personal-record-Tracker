import { subDays, addDays } from "date-fns";

export interface ParsedQuickRecord {
  type: "task" | "habit" | "time" | "money" | "journal";
  occurred_at: string; // ISO date-time string
  title: string;
  numeric_value: number | null;
  unit: string | null;
  category_name?: string | null;
  confidence: number;
  rawText: string;
}

export interface ParseResult {
  records: ParsedQuickRecord[];
  source: "gemini" | "heuristic";
  summary: string;
}

/**
 * Intelligent deterministic heuristic parser for parsing natural language
 * statements like "45 min run, spent $14 on lunch, finished reading chapter 4"
 */
export function parseNaturalLanguageHeuristic(
  text: string,
  referenceDateStr?: string
): ParsedQuickRecord[] {
  const baseDate = referenceDateStr ? new Date(referenceDateStr) : new Date();
  const baseDateISO = baseDate.toISOString();

  // Split into clauses by comma, "and", semicolon, or newline
  const clauses = text
    .split(/,|\band\b|;|\n/gi)
    .map((c) => c.trim())
    .filter((c) => c.length > 2);

  if (clauses.length === 0 && text.trim().length > 0) {
    clauses.push(text.trim());
  }

  const results: ParsedQuickRecord[] = [];

  for (const clause of clauses) {
    let dateISO = baseDateISO;
    let cleanClause = clause;

    // Detect relative date keywords
    if (/\byesterday\b/i.test(clause)) {
      dateISO = subDays(baseDate, 1).toISOString();
      cleanClause = cleanClause.replace(/\byesterday\b/gi, "").trim();
    } else if (/\btomorrow\b/i.test(clause)) {
      dateISO = addDays(baseDate, 1).toISOString();
      cleanClause = cleanClause.replace(/\btomorrow\b/gi, "").trim();
    } else if (/\btoday\b/i.test(clause)) {
      dateISO = baseDate.toISOString();
      cleanClause = cleanClause.replace(/\btoday\b/gi, "").trim();
    }

    // 1. Check for MONEY ($12.50, spent 30, bought coffee for 5, €20, £15)
    const moneyMatch = cleanClause.match(/([$€£])\s*([0-9]+(?:\.[0-9]{1,2})?)|(?:spent|cost|paid|bought|for)\s+([0-9]+(?:\.[0-9]{1,2})?)\s*([$€£])?/i);
    if (moneyMatch || /\b(?:spent|paid|cost|bought|purchase|groceries|lunch|dinner|coffee|uber)\b/i.test(cleanClause)) {
      const amountStr = moneyMatch ? (moneyMatch[2] || moneyMatch[3]) : cleanClause.match(/([0-9]+(?:\.[0-9]{1,2})?)/)?.[1];
      const amount = amountStr ? parseFloat(amountStr) : null;
      const currencySymbol = moneyMatch ? (moneyMatch[1] || moneyMatch[4] || "$") : "$";
      
      let title = cleanClause
        .replace(/[$€£]/g, "")
        .replace(/\b(?:spent|cost|paid|bought|for)\b/gi, "")
        .replace(/\b[0-9]+(?:\.[0-9]{1,2})?\b/g, "")
        .trim();
      
      if (!title) title = "Expense";

      results.push({
        type: "money",
        occurred_at: dateISO,
        title: title.charAt(0).toUpperCase() + title.slice(1),
        numeric_value: amount,
        unit: currencySymbol,
        category_name: inferCategory(`${cleanClause} ${title}`, "money"),
        confidence: 0.9,
        rawText: clause,
      });
      continue;
    }

    // 2. Check for TIME (worked 2h, 45 mins of coding, studied 1.5 hours)
    const timeMatch = cleanClause.match(/([0-9]+(?:\.[0-9]{1,2})?)\s*(hours?|hrs?|h|mins?|minutes?)\b/i);
    if (timeMatch || /\b(?:worked|studied|meeting|coding|session|call with)\b/i.test(cleanClause)) {
      let durationHours: number | null = null;
      const unit = "hours";

      if (timeMatch) {
        const val = parseFloat(timeMatch[1]);
        const matchedUnit = timeMatch[2].toLowerCase();
        if (matchedUnit.startsWith("min")) {
          durationHours = Math.round((val / 60) * 100) / 100;
        } else {
          durationHours = val;
        }
      }

      let title = cleanClause
        .replace(/([0-9]+(?:\.[0-9]{1,2})?)\s*(hours?|hrs?|h|mins?|minutes?)/gi, "")
        .replace(/\b(?:worked|studied|for|on)\b/gi, "")
        .trim();
      
      if (!title) title = "Focus Time";

      results.push({
        type: "time",
        occurred_at: dateISO,
        title: title.charAt(0).toUpperCase() + title.slice(1),
        numeric_value: durationHours,
        unit,
        category_name: inferCategory(`${cleanClause} ${title}`, "time"),
        confidence: 0.88,
        rawText: clause,
      });
      continue;
    }

    // 3. Check for HABIT (ran 5km, 20 pushups, 8 glasses water, meditated, gym, 10000 steps)
    const habitMetricMatch = cleanClause.match(/([0-9]+)\s*(pushups?|push-ups?|glasses|cups|pages|km|miles|steps|reps)\b/i);
    if (habitMetricMatch || /\b(?:run|ran|walk|walked|gym|workout|exercise|meditated|water|read|reading|flossed)\b/i.test(cleanClause)) {
      const val = habitMetricMatch ? parseInt(habitMetricMatch[1], 10) : 1;
      const unit = habitMetricMatch ? habitMetricMatch[2].toLowerCase() : "count";

      let title = cleanClause
        .replace(/([0-9]+)\s*(pushups?|push-ups?|glasses|cups|pages|km|miles|steps|reps)/gi, "")
        .trim();
      
      if (!title) title = "Habit check-in";

      results.push({
        type: "habit",
        occurred_at: dateISO,
        title: title.charAt(0).toUpperCase() + title.slice(1),
        numeric_value: val,
        unit,
        category_name: inferCategory(`${cleanClause} ${unit}`, "habit"),
        confidence: 0.85,
        rawText: clause,
      });
      continue;
    }

    // 4. Check for TASK (finish, todo, call, send, email, submit, write, review, prepare)
    if (/\b(?:task|todo|finish|finished|completed|call|send|submit|write|prepare|email|fix|ship)\b/i.test(cleanClause)) {
      let title = cleanClause
        .replace(/\b(?:task|todo|finished|completed|finish)\b/gi, "")
        .trim();
      
      if (!title) title = cleanClause;

      results.push({
        type: "task",
        occurred_at: dateISO,
        title: title.charAt(0).toUpperCase() + title.slice(1),
        numeric_value: null,
        unit: null,
        category_name: inferCategory(`${cleanClause} ${title}`, "task"),
        confidence: 0.85,
        rawText: clause,
      });
      continue;
    }

    // 5. Default / Journal Note
    results.push({
      type: "journal",
      occurred_at: dateISO,
      title: cleanClause.charAt(0).toUpperCase() + cleanClause.slice(1),
      numeric_value: null,
      unit: null,
      category_name: "Personal",
      confidence: 0.7,
      rawText: clause,
    });
  }

  return results;
}

function inferCategory(text: string, type: string): string {
  const lower = text.toLowerCase();
  if (/fitness|gym|run|ran|walk|pushup|workout|exercise/i.test(lower)) return "Fitness";
  if (/lunch|dinner|breakfast|food|coffee|groceries|snack|restaurant/i.test(lower)) return "Food & Dining";
  if (/coding|work|meeting|project|client|deploy|code|review/i.test(lower)) return "Work & Career";
  if (/study|reading|book|learn|course/i.test(lower)) return "Learning";
  if (/uber|gas|transport|bus|train|flight/i.test(lower)) return "Transportation";
  if (/doctor|medicine|health|dentist/i.test(lower)) return "Health";
  if (type === "money") return "Expenses";
  if (type === "time") return "Deep Work";
  if (type === "habit") return "Daily Habits";
  return "General";
}

/**
 * Parses user input using Gemini API if key is present, with automatic fallback
 * to rule-based parser.
 */
export async function parseNaturalLanguageRecords(
  input: string,
  referenceDateStr?: string
): Promise<ParseResult> {
  const trimmed = input.trim();
  if (!trimmed) {
    return { records: [], source: "heuristic", summary: "Empty input" };
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const prompt = `You are a high-accuracy assistant that parses personal records from natural language.
Today's reference date is: ${referenceDateStr || new Date().toISOString().slice(0, 10)}.
Parse the following user input into structured records. Return ONLY a valid JSON array of objects with keys:
- type: 'task' | 'habit' | 'time' | 'money' | 'journal'
- occurred_at: ISO 8601 string (e.g. 2026-11-08T12:00:00.000Z)
- title: concise title/description
- numeric_value: number or null (e.g. 14.50 for money, 1.5 for hours of time, 20 for habit count)
- unit: string or null (e.g. '$', 'hours', 'pushups', 'km')
- category_name: suggested category string
- confidence: number between 0.0 and 1.0

User input: "${trimmed}"`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (response.ok) {
        const json = await response.json();
        const candidate = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (candidate) {
          const parsed = JSON.parse(candidate);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const records: ParsedQuickRecord[] = parsed.map((item) => ({
              type: ["task", "habit", "time", "money", "journal"].includes(item.type)
                ? item.type
                : "task",
              occurred_at: item.occurred_at || new Date().toISOString(),
              title: item.title || "Record",
              numeric_value: typeof item.numeric_value === "number" ? item.numeric_value : null,
              unit: item.unit || null,
              category_name: item.category_name || "General",
              confidence: typeof item.confidence === "number" ? item.confidence : 0.95,
              rawText: trimmed,
            }));
            return {
              records,
              source: "gemini",
              summary: `Parsed ${records.length} record(s) with AI`,
            };
          }
        }
      }
    } catch {
      // Fall through to heuristic parser on any API failure
    }
  }

  const heuristicRecords = parseNaturalLanguageHeuristic(trimmed, referenceDateStr);
  return {
    records: heuristicRecords,
    source: "heuristic",
    summary: `Parsed ${heuristicRecords.length} record(s)`,
  };
}
