"use client";

import * as React from "react";
import { Download, FileSpreadsheet, Calendar, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RecordType } from "@/types/records";
import { format, subDays } from "date-fns";

export function CsvExportCard() {
  const [fromDate, setFromDate] = React.useState(
    format(subDays(new Date(), 30), "yyyy-MM-dd")
  );
  const [toDate, setToDate] = React.useState(format(new Date(), "yyyy-MM-dd"));
  const [recordType, setRecordType] = React.useState<RecordType | "all">("all");
  const [isExporting, setIsExporting] = React.useState(false);

  function handleDownload() {
    setIsExporting(true);
    const params = new URLSearchParams({
      from: fromDate,
      to: toDate,
      type: recordType,
    });

    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/api/export/csv?${params.toString()}`;
    setTimeout(() => setIsExporting(false), 1500);
  }

  return (
    <div className="rounded-lg border border-border bg-card p-5 sm:p-6 shadow-sm text-left space-y-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
          <FileSpreadsheet className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold tracking-tight text-foreground">
            Export Records to CSV
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Download your raw logging history for any selected date range. Compatible with Excel, Google Sheets, and data tools.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-b border-border/50 py-4">
        {/* From Date */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-foreground flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            From Date
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {/* To Date */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-foreground flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            To Date
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {/* Record Type Filter */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-foreground flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" />
            Record Type Filter
          </label>
          <select
            value={recordType}
            onChange={(e) => setRecordType(e.target.value as any)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">All Record Types</option>
            <option value="task">Tasks Only</option>
            <option value="habit">Habits Only</option>
            <option value="time">Focus Time Logs Only</option>
            <option value="money">Financial Transactions Only</option>
            <option value="journal">Journal Reflections Only</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
        <p className="text-xs text-muted-foreground">
          Includes timestamps, custom category tags, status, numeric values, and payload details.
        </p>

        <Button
          onClick={handleDownload}
          isLoading={isExporting}
          className="gap-2 w-full sm:w-auto"
        >
          <Download className="h-4 w-4" />
          Download CSV File
        </Button>
      </div>
    </div>
  );
}
