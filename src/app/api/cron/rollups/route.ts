import { NextRequest, NextResponse } from "next/server";
import { runNightlyRollupsForAllUsers } from "@/lib/rollups/engine";
import { verifyCronAuthorization } from "@/lib/security/cron-auth";

export async function GET(request: NextRequest) {
  if (!verifyCronAuthorization(request)) {
    return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
  }

  try {
    const result = await runNightlyRollupsForAllUsers();
    return NextResponse.json({
      success: true,
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
