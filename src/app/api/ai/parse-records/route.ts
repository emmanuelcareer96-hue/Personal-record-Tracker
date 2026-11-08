import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseNaturalLanguageRecords } from "@/lib/ai/quick-add-parser";
import { z } from "zod";

const ParseRequestSchema = z.object({
  input: z.string().min(1, "Input text is required").max(1000),
  referenceDate: z.string().optional(),
});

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
    const parsed = ParseRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { input, referenceDate } = parsed.data;
    const result = await parseNaturalLanguageRecords(input, referenceDate);

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to parse records" },
      { status: 500 }
    );
  }
}
