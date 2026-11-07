import { NextRequest, NextResponse } from "next/server";
import { dispatchScheduledDigests } from "@/lib/email/service";
import { verifyCronAuthorization } from "@/lib/security/cron-auth";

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
  if (!verifyCronAuthorization(req)) {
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
