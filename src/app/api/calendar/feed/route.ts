import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { format } from "date-fns";

export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get("token");
    if (!token || token.length < 16) {
      return new NextResponse("Unauthorized: Invalid or missing calendar token", {
        status: 401,
        headers: { "Content-Type": "text/plain" },
      });
    }

    const supabase = createServiceClient();

    // Verify token against profiles
    const { data: profile, error: profileError } = await (supabase
      .from("profiles") as any)
      .select("id, timezone")
      .eq("calendar_token", token)
      .single();

    if (profileError || !profile) {
      return new NextResponse("Unauthorized: Calendar token not found", {
        status: 401,
        headers: { "Content-Type": "text/plain" },
      });
    }

    // Fetch records for the user from last 60 days to next 30 days
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
    const thirtyDaysAhead = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const { data: records, error: recordsError } = await (supabase
      .from("records") as any)
      .select("id, type, title, numeric_value, unit, occurred_at, status, categories(name)")
      .eq("user_id", profile.id)
      .is("deleted_at", null)
      .gte("occurred_at", sixtyDaysAgo)
      .lte("occurred_at", thirtyDaysAhead)
      .order("occurred_at", { ascending: false });

    if (recordsError) {
      return new NextResponse("Failed to retrieve calendar records", { status: 500 });
    }

    // Format RFC 5545 iCalendar standard
    const nowUtc = format(new Date(), "yyyyMMdd'T'HHmmss'Z'");

    const lines: string[] = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Personal Records Tracker//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Personal Records Tracker",
      "X-WR-TIMEZONE:" + (profile.timezone || "UTC"),
    ];

    for (const rec of (records as any[]) || []) {
      const occDate = new Date(rec.occurred_at);
      const dtStart = format(occDate, "yyyyMMdd'T'HHmmss'Z'");
      // End 30 mins later or duration based
      const durationMs = rec.type === "time" && rec.numeric_value
        ? rec.numeric_value * 60 * 60 * 1000
        : 30 * 60 * 1000;
      const dtEnd = format(new Date(occDate.getTime() + durationMs), "yyyyMMdd'T'HHmmss'Z'");

      const categoryName = (rec.categories as any)?.name || "General";
      const valueStr = rec.numeric_value !== null ? ` (${rec.numeric_value} ${rec.unit || ""})` : "";
      const summary = `[${rec.type.toUpperCase()}] ${rec.title}${valueStr}`;
      const description = `Type: ${rec.type}\\nCategory: ${categoryName}\\nStatus: ${rec.status || "N/A"}`;

      lines.push(
        "BEGIN:VEVENT",
        `UID:${rec.id}@personalrecordstracker.com`,
        `DTSTAMP:${nowUtc}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${summary.replace(/,/g, "\\,").replace(/;/g, "\\;")}`,
        `DESCRIPTION:${description}`,
        `CATEGORIES:${categoryName.toUpperCase()}`,
        "END:VEVENT"
      );
    }

    lines.push("END:VCALENDAR");

    const icsContent = lines.join("\r\n");

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'inline; filename="personal-records.ics"',
        "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
      },
    });
  } catch (err: any) {
    return new NextResponse(`Internal error: ${err.message}`, { status: 500 });
  }
}
