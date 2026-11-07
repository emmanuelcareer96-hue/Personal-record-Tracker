import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getDayRecords, createNewRecord, getUserProfile } from "@/lib/services/records";
import { getTodayDateInTimezone } from "@/lib/utils/dates";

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
  const dateStr = searchParams.get("date") || getTodayDateInTimezone(timezone);

  try {
    const result = await getDayRecords(user.id, dateStr, timezone);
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
