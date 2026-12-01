import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkUserEntitlement } from "@/lib/goals/entitlements";
import { getUserInsights } from "@/lib/goals/engine/insights";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlement = await checkUserEntitlement(user.id);
  if (!entitlement.entitled) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const insights = await getUserInsights(user.id);
    return NextResponse.json({ insights });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
