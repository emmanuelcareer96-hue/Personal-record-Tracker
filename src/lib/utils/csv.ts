import { EnrichedRecord } from "@/types/records";
import { format, parseISO } from "date-fns";

/**
 * Escapes a single CSV cell value properly handling commas, double quotes, and newlines
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  const stringValue = String(value);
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
 * Converts a list of records into standard CSV string
 */
export function generateRecordsCsv(records: EnrichedRecord[]): string {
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
    try {
      occurredFormatted = format(parseISO(r.occurred_at), "yyyy-MM-dd HH:mm:ss");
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
      r.created_at,
      payloadJson,
    ].map(escapeCsvCell);
  });

  const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n");

  // UTF-8 BOM so Excel opens it with correct encoding
  return `\uFEFF${csvContent}`;
}
