"use client";

import * as React from "react";
import { UploadCloud, CheckCircle2, AlertCircle, Loader2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

interface ParsedImportRow {
  occurred_at: string;
  type: "task" | "habit" | "time" | "money" | "journal";
  title: string;
  numeric_value?: number | null;
  unit?: string | null;
  status?: "todo" | "doing" | "done" | null;
}

export function CsvImportCard() {
  const { addToast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [fileName, setFileName] = React.useState<string | null>(null);
  const [parsedRows, setParsedRows] = React.useState<ParsedImportRow[]>([]);
  const [parseError, setParseError] = React.useState<string | null>(null);
  const [isImporting, setIsImporting] = React.useState(false);

  function parseCSVLine(line: string): string[] {
    const values: string[] = [];
    let current = "";
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (insideQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === "," && !insideQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    return values;
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setParseError(null);
    setParsedRows([]);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) {
          setParseError("The selected file is empty.");
          return;
        }

        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) {
          setParseError("CSV must contain a header row and at least one data record.");
          return;
        }

        const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ""));
        const dateIdx = headers.findIndex((h) => h === "occurred_at" || h === "date" || h === "timestamp");
        const typeIdx = headers.findIndex((h) => h === "type" || h === "category_type");
        const titleIdx = headers.findIndex((h) => h === "title" || h === "name" || h === "description");
        const valIdx = headers.findIndex((h) => h === "numeric_value" || h === "value" || h === "amount" || h === "duration");
        const unitIdx = headers.findIndex((h) => h === "unit");
        const statusIdx = headers.findIndex((h) => h === "status");

        if (titleIdx === -1) {
          setParseError('Missing required column: "title" (or "name").');
          return;
        }

        const validTypes = new Set(["task", "habit", "time", "money", "journal"]);
        const rows: ParsedImportRow[] = [];

        for (let i = 1; i < lines.length; i++) {
          const cols = parseCSVLine(lines[i]);
          const title = cols[titleIdx];
          if (!title) continue;

          let type = (typeIdx !== -1 ? cols[typeIdx]?.toLowerCase() : "task") as any;
          if (!validTypes.has(type)) {
            type = "task";
          }

          const occurredAt = dateIdx !== -1 && cols[dateIdx] ? cols[dateIdx] : new Date().toISOString();
          const rawVal = valIdx !== -1 && cols[valIdx] ? parseFloat(cols[valIdx]) : null;
          const numericValue = rawVal !== null && !isNaN(rawVal) && rawVal >= 0 ? rawVal : null;
          const unit = unitIdx !== -1 ? cols[unitIdx] || null : null;

          let status = statusIdx !== -1 ? cols[statusIdx]?.toLowerCase() : null;
          if (status !== "todo" && status !== "doing" && status !== "done") {
            status = type === "task" ? "todo" : null;
          }

          rows.push({
            occurred_at: occurredAt,
            type,
            title,
            numeric_value: numericValue,
            unit,
            status: status as any,
          });

          if (rows.length >= 500) break; // Maximum 500 records
        }

        if (rows.length === 0) {
          setParseError("No valid rows could be extracted from this CSV file.");
        } else {
          setParsedRows(rows);
        }
      } catch (err: any) {
        setParseError(`Failed to parse CSV: ${err.message}`);
      }
    };

    reader.readAsText(file);
  }

  async function handleImport() {
    if (parsedRows.length === 0) return;

    setIsImporting(true);
    try {
      const res = await fetch("/api/records/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ records: parsedRows }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to import records.");
      }

      addToast({
        type: "success",
        title: "Import complete",
        message: data.message || `Successfully imported ${parsedRows.length} records.`,
      });

      setFileName(null);
      setParsedRows([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err: any) {
      addToast({
        type: "error",
        title: "Import failed",
        message: err.message || "Could not complete import.",
      });
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5 sm:p-6 shadow-sm text-left space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
          <UploadCloud className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold tracking-tight text-foreground">
            CSV Import
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Migrate or import records from external tools. Supports columns: <code className="text-[11px] font-mono bg-muted px-1 py-0.5 rounded">title</code>, <code className="text-[11px] font-mono bg-muted px-1 py-0.5 rounded">type</code>, <code className="text-[11px] font-mono bg-muted px-1 py-0.5 rounded">date</code>, <code className="text-[11px] font-mono bg-muted px-1 py-0.5 rounded">value</code>, <code className="text-[11px] font-mono bg-muted px-1 py-0.5 rounded">status</code>.
          </p>
        </div>
      </div>

      <div className="rounded-lg border-2 border-dashed border-border p-6 text-center space-y-3 bg-muted/20">
        <input
          type="file"
          ref={fileInputRef}
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="hidden"
          id="csv-file-input"
        />

        <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <FileText className="h-5 w-5" />
        </div>

        <div className="space-y-1">
          <p className="text-xs font-medium text-foreground">
            {fileName ? (
              <span className="font-semibold text-foreground">{fileName}</span>
            ) : (
              "Select a CSV file to upload"
            )}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Up to 500 rows per batch. Automatic rollup recalculation included.
          </p>
        </div>

        <div>
          <label htmlFor="csv-file-input">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              Browse CSV File
            </Button>
          </label>
        </div>
      </div>

      {parseError && (
        <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{parseError}</span>
        </div>
      )}

      {parsedRows.length > 0 && (
        <div className="rounded-md border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-400 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Ready to import {parsedRows.length} valid records
          </span>
          <Button
            size="sm"
            onClick={handleImport}
            disabled={isImporting}
            className="text-xs h-8"
          >
            {isImporting ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin mr-1.5" />
                Importing...
              </>
            ) : (
              "Confirm & Import"
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
