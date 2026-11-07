import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getDayRecords, getAllRecords, createNewRecord, getUserProfile } from "@/lib/services/records";
import { getTodayDateInTimezone } from "@/lib/utils/dates";
import { RecordType } from "@/types/records";
import { checkRateLimit } from "@/lib/security/rate-limit";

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
  const isAll = searchParams.get("all") === "true";
  const dateStr = searchParams.get("date");
  const limit = Math.min(Math.max(parseInt(searchParams.get("limit") || "100", 10), 1), 500);
  const offset = Math.max(parseInt(searchParams.get("offset") || "0", 10), 0);
  const typeFilter = searchParams.get("type") as RecordType | null;

  try {
    if (isAll || (!dateStr && searchParams.has("limit"))) {
      const result = await getAllRecords(user.id, {
        limit,
        offset,
        type: typeFilter || undefined,
      });
      return NextResponse.json(result);
    }

    const targetDate = dateStr || getTodayDateInTimezone(timezone);
    const result = await getDayRecords(user.id, targetDate, timezone);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rlResult = checkRateLimit(`records-write:${user.id}`, { windowMs: 60000, maxRequests: 60 });
  if (!rlResult.success) {
    return NextResponse.json(
      { error: "Too many write requests. Please slow down." },
      { status: 429 }
    );
  }

  const profile = await getUserProfile(user.id);
  const timezone = profile.timezone || "UTC";

  try {
    const body = await request.json();
    const newRecord = await createNewRecord(user.id, body, timezone);
    return NextResponse.json(newRecord, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
