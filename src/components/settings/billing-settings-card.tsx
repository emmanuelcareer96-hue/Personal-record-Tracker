"use client";

import * as React from "react";
import { useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Globe,
  Sparkles,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface BillingSettingsProps {
  subscriptionStatus?: string | null;
  trialEndsAt?: string | null;
  planId?: string | null;
  billingProvider?: string | null;
  customerId?: string | null;
}

export function BillingSettingsCard({
  subscriptionStatus = "trialing",
  trialEndsAt,
  planId,
  billingProvider = "stripe",
  customerId,
}: BillingSettingsProps) {
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Calculate days remaining if trialing
  let daysRemaining = 14;
  if (trialEndsAt) {
    const end = new Date(trialEndsAt).getTime();
    const now = Date.now();
    daysRemaining = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
  }

  const handleOpenPortal = async () => {
    setIsOpeningPortal(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/billing/portal", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to open billing portal");
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to launch billing portal");
      setIsOpeningPortal(false);
    }
  };

  const planNames: Record<string, string> = {
    solo_monthly: "Solo Monthly ($14/mo)",
    founder_annual: "Founder Annual ($99/yr)",
    lifetime: "Lifetime License ($199)",
    trial: "14-Day Free Trial",
  };

  const isSubscribed = subscriptionStatus === "active";

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-4">
        <div>
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" />
            Subscription & Billing
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage your subscription tier, billing gateway, payment method, and receipts.
          </p>
        </div>

        {/* Status Badge */}
        <div>
          {isSubscribed ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Active Subscription
            </span>
          ) : subscriptionStatus === "trialing" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              <Clock className="h-3.5 w-3.5" />
              14-Day Free Trial ({daysRemaining} days left)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-3.5 w-3.5" />
              {subscriptionStatus ? subscriptionStatus.toUpperCase() : "INACTIVE"}
            </span>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive font-medium">
          {errorMsg}
        </div>
      )}

      {/* Subscription Information Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border border-border/60 bg-muted/30 p-3.5">
          <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            Current Plan
          </div>
          <div className="mt-1 text-sm font-bold text-foreground">
            {planId ? planNames[planId] || planId : "14-Day Free Trial"}
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5">
            {isSubscribed ? "All features unlocked" : "Full access trial"}
          </div>
        </div>

        <div className="rounded-lg border border-border/60 bg-muted/30 p-3.5">
          <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            Payment Gateway
          </div>
          <div className="mt-1 text-sm font-bold text-foreground flex items-center gap-1.5">
            {billingProvider === "lemonsqueezy" ? (
              <>
                <Globe className="h-4 w-4 text-amber-500" />
                <span>Lemon Squeezy</span>
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4 text-indigo-500" />
                <span>Stripe</span>
              </>
            )}
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5">
            {billingProvider === "lemonsqueezy" ? "PayPal & Global Tax" : "Cards & Apple Pay"}
          </div>
        </div>

        <div className="rounded-lg border border-border/60 bg-muted/30 p-3.5">
          <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            Data Guarantee
          </div>
          <div className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            <span>Zero Lock-in</span>
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5">
            Full CSV export anytime
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <div className="text-xs text-muted-foreground">
          {isSubscribed ? (
            <span>Manage billing details, view receipts, or update payment method through your provider portal.</span>
          ) : (
            <span>Upgrade to a paid plan anytime to ensure uninterrupted access and support ongoing development.</span>
          )}
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {isSubscribed && customerId ? (
            <Button
              onClick={handleOpenPortal}
              disabled={isOpeningPortal}
              variant="outline"
              size="sm"
              className="w-full sm:w-auto text-xs font-medium cursor-pointer"
            >
              {isOpeningPortal ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Loading Portal...
                </>
              ) : (
                <>
                  Manage Subscription
                  <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                </>
              )}
            </Button>
          ) : (
            <Link href="/pricing" className="w-full sm:w-auto">
              <Button size="sm" className="w-full sm:w-auto text-xs font-semibold cursor-pointer">
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                Upgrade Plan
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
