import { EnrichedRecord } from "@/types/records";
import { format, parseISO } from "date-fns";
import { toZonedTime } from "date-fns-tz";

/**
 * Escapes a single CSV cell value properly handling commas, double quotes, and newlines.
 * Sanitizes formula-injection characters (=, +, -, @, \t) per OWASP recommendations
 * to prevent spreadsheet code execution when exported files are opened.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  let stringValue = String(value);

  // Neutralize CSV formula injection characters
  const firstChar = stringValue.charAt(0);
  if (
    firstChar === "=" ||
    firstChar === "+" ||
    firstChar === "-" ||
    firstChar === "@" ||
    firstChar === "\t"
  ) {
    stringValue = `'${stringValue}`;
  }

  if (
    stringValue.includes(",") ||
    stringValue.includes('"') ||
    stringValue.includes("\n") ||
    stringValue.includes("\r")
  ) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}

/**
 * Converts a list of records into standard CSV string with proper timezone formatting.
 */
export function generateRecordsCsv(records: EnrichedRecord[], timezone: string = "UTC"): string {
  const headers = [
    "ID",
    "Type",
    "Category",
    "Title",
    "Status",
    "Numeric Value",
    "Unit",
    "Occurred At",
    "Created At",
    "Payload Details",
  ];

  const rows = records.map((r) => {
    let occurredFormatted = r.occurred_at;
    let createdFormatted = r.created_at;

    try {
      const zonedOccurred = toZonedTime(parseISO(r.occurred_at), timezone);
      occurredFormatted = format(zonedOccurred, "yyyy-MM-dd HH:mm:ss");
    } catch {
      // fallback
    }

    try {
      const zonedCreated = toZonedTime(parseISO(r.created_at), timezone);
      createdFormatted = format(zonedCreated, "yyyy-MM-dd HH:mm:ss");
    } catch {
      // fallback
    }

    const payloadJson = r.payload ? JSON.stringify(r.payload) : "";

    return [
      r.id,
      r.type,
      r.category?.name || "Uncategorized",
      r.title,
      r.status || "",
      r.numeric_value !== null ? String(r.numeric_value) : "",
      r.unit || "",
      occurredFormatted,
      createdFormatted,
      payloadJson,
    ].map(escapeCsvCell);
  });

  const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n");

  // UTF-8 BOM so Excel opens it with correct encoding
  return `\uFEFF${csvContent}`;
}
