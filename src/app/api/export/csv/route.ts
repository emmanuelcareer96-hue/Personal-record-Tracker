import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserProfile } from "@/lib/services/records";
import { getUtcBoundsForLocalDate } from "@/lib/utils/dates";
import { generateRecordsCsv } from "@/lib/utils/csv";
import { EnrichedRecord, RecordType } from "@/types/records";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await getUserProfile(user.id);
  const timezone = profile.timezone || "UTC";

  const { searchParams } = new URL(request.url);
  const fromDate = searchParams.get("from") || "2020-01-01";
  const toDate = searchParams.get("to") || new Date().toISOString().substring(0, 10);
  const typeFilter = searchParams.get("type");

  try {
    const fromBounds = getUtcBoundsForLocalDate(fromDate, timezone);
    const toBounds = getUtcBoundsForLocalDate(toDate, timezone);

    let query = supabase
      .from("records")
      .select(`
        *,
        category:categories(name, color)
      `)
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .gte("occurred_at", fromBounds.startUtc)
      .lt("occurred_at", toBounds.endUtc)
      .order("occurred_at", { ascending: false });

    if (typeFilter && typeFilter !== "all") {
      query = query.eq("type", typeFilter as RecordType);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    const records = (data || []) as unknown as EnrichedRecord[];
    const csvData = generateRecordsCsv(records, timezone);

    const filename = `personal-records-${fromDate}-to-${toDate}.csv`;

    return new Response(csvData, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-cache",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
