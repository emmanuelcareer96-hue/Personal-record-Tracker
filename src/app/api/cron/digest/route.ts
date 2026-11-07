import { NextRequest, NextResponse } from "next/server";
import { dispatchScheduledDigests } from "@/lib/email/service";

/**
 * Scheduled Cron job to dispatch weekly or monthly email digests
 * Triggered by Supabase pg_cron, Vercel Cron, or manual curl
 * Headers: Authorization: Bearer <CRON_SECRET>
 * Query: ?period=week (default) or ?period=month
 */
export async function GET(req: NextRequest) {
  return handleDigestCron(req);
}

export async function POST(req: NextRequest) {
  return handleDigestCron(req);
}

async function handleDigestCron(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  const providedSecret = authHeader?.replace("Bearer ", "") || req.nextUrl.searchParams.get("secret");

  if (!cronSecret || providedSecret !== cronSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const period = req.nextUrl.searchParams.get("period") === "month" ? "month" : "week";

  try {
    const result = await dispatchScheduledDigests(period);
    return NextResponse.json({
      success: true,
      period,
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("[Digest Cron Exception]:", error);
    return NextResponse.json(
      { error: error.message || "Failed to dispatch digests" },
      { status: 500 }
    );
  }
}
