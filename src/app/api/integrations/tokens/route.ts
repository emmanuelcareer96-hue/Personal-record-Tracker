import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import crypto from "crypto";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile, error } = await (supabase
      .from("profiles") as any)
      .select("api_key, calendar_token")
      .eq("id", user.id)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      apiKey: (profile as any)?.api_key || null,
      calendarToken: (profile as any)?.calendar_token || null,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const type = body.type; // 'apiKey' | 'calendarToken'

    const newToken = crypto.randomBytes(24).toString("hex");
    const updatePayload: Record<string, string> = {};

    if (type === "apiKey") {
      updatePayload.api_key = newToken;
    } else if (type === "calendarToken") {
      updatePayload.calendar_token = newToken;
    } else {
      return NextResponse.json({ error: "Invalid token type" }, { status: 400 });
    }

    const { error } = await (supabase
      .from("profiles") as any)
      .update(updatePayload)
      .eq("id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      type,
      token: newToken,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
