import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { checkUserEntitlement } from "@/lib/goals/entitlements";
import { isShareTokenValid } from "@/lib/goals/engine/reviews";
import crypto from "crypto";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const shareToken = searchParams.get("token");
  const serviceClient = createServiceClient() as any;

  // Public token lookup for Upline / Sponsor recipient
  if (shareToken) {
    const { data: delivery, error } = await serviceClient
      .from("report_deliveries")
      .select("*, reviews(*), accountability_recipients(*)")
      .eq("share_token", shareToken)
      .maybeSingle();

    if (error || !delivery) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    if (!isShareTokenValid(delivery.token_expires_at, delivery.approved_by_owner_at)) {
      return NextResponse.json(
        { error: "This accountability report link has expired or has not been approved." },
        { status: 403 }
      );
    }

    // Record first view timestamp
    if (!delivery.first_viewed_at) {
      await serviceClient
        .from("report_deliveries")
        .update({
          first_viewed_at: new Date().toISOString(),
          delivery_status: "viewed",
        })
        .eq("id", delivery.id);
    }

    return NextResponse.json({
      report: delivery.reviews,
      recipient: delivery.accountability_recipients,
      expiresAt: delivery.token_expires_at,
      approvedAt: delivery.approved_by_owner_at,
    });
  }

  // Authenticated owner list of deliveries
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlement = await checkUserEntitlement(user.id);
  if (!entitlement.entitled) {
    return NextResponse.json(
      { error: "Forbidden: Goals Command Center entitlement required" },
      { status: 403 }
    );
  }

  const { data: deliveries } = await serviceClient
    .from("report_deliveries")
    .select("*, accountability_recipients(name, role, cadence), reviews(review_type, period_start, period_end, score_out_of_10)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return NextResponse.json({ deliveries: deliveries || [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlement = await checkUserEntitlement(user.id);
  if (!entitlement.entitled) {
    return NextResponse.json(
      { error: "Forbidden: Goals Command Center entitlement required" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const { reviewId, recipientId, channel = "share_link", expiresDays = 14 } = body;

    if (!reviewId) {
      return NextResponse.json({ error: "Missing reviewId" }, { status: 400 });
    }

    const shareToken = crypto.randomBytes(24).toString("hex");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + expiresDays * 24 * 60 * 60 * 1000).toISOString();

    const serviceClient = createServiceClient() as any;

    // Verify review belongs to user
    const { data: review } = await serviceClient
      .from("reviews")
      .select("id")
      .eq("id", reviewId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    const { data: delivery, error } = await serviceClient
      .from("report_deliveries")
      .insert({
        user_id: user.id,
        review_id: reviewId,
        recipient_id: recipientId || null,
        share_token: shareToken,
        token_expires_at: expiresAt,
        approved_by_owner_at: now.toISOString(),
        delivery_channel: channel,
        delivery_status: "approved",
        sent_at: now.toISOString(),
      })
      .select("*, accountability_recipients(name, role, cadence)")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, delivery });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
