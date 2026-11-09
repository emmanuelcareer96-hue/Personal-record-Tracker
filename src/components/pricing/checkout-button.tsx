"use client";

import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Loader2,
  ArrowRight,
  ShieldCheck,
  X,
  Lock,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  planId: "solo_monthly" | "founder_annual" | "lifetime";
  planName?: string;
  popular?: boolean;
}

export function CheckoutButton({ planId, planName, popular }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const planTitles: Record<string, { title: string; price: string; period: string }> = {
    solo_monthly: { title: "Solo Monthly", price: "$14", period: "per month" },
    founder_annual: { title: "Founder Annual", price: "$99", period: "per year ($8.25/mo)" },
    lifetime: { title: "Lifetime License", price: "$199", period: "one-time payment" },
  };

  const currentPlan = planTitles[planId] || { title: planName || "Pro Plan", price: "$14", period: "" };

  const handleCheckout = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });

      if (res.status === 401) {
        // Not logged in -> redirect to register with chosen plan
        router.push(`/register?plan=${planId}`);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create Stripe checkout session");
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Checkout could not be initialized");
      setIsLoading(false);
    }
  };

  return (
    <>
      <Button
        variant={popular ? "default" : "outline"}
        onClick={() => setIsOpen(true)}
        className="w-full text-xs font-semibold py-2.5 flex items-center justify-center gap-1.5 shadow-sm hover:opacity-90 transition-all cursor-pointer"
      >
        <span>Upgrade to {currentPlan.title}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Button>

      {/* High-Converting, Secure Stripe Checkout Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in-50"
            onClick={() => !isLoading && setIsOpen(false)}
          />

          {/* Modal Container */}
          <div className="relative z-50 w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl transition-all animate-in zoom-in-95 duration-150 text-foreground">
            {/* Close Button */}
            <button
              onClick={() => !isLoading && setIsOpen(false)}
              className="absolute top-4 right-4 rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              aria-label="Close checkout modal"
              disabled={isLoading}
            >
              <X className="h-4 w-4" />
            </button>

            {/* Header */}
            <div className="space-y-1.5 text-left mb-6">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-500">
                <Sparkles className="h-3 w-3" />
                <span>Stripe Verified Checkout</span>
              </div>
              <h3 className="text-xl font-bold tracking-tight text-foreground">
                Upgrade to {currentPlan.title}
              </h3>
              <p className="text-xs text-muted-foreground">
                Total investment:{" "}
                <span className="font-bold text-foreground text-sm">{currentPlan.price}</span>{" "}
                {currentPlan.period}.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive font-medium">
                {errorMsg}
              </div>
            )}

            {/* Payment Method Highlights */}
            <div className="rounded-xl border border-border bg-background/60 p-4 mb-5 space-y-3 text-left">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500 shrink-0">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-foreground">Powered by Stripe</h4>
                  <p className="text-xs text-muted-foreground">Credit & Debit Cards, Apple Pay, Google Pay</p>
                </div>
              </div>

              <div className="border-t border-border/40 pt-3 flex flex-wrap gap-2 text-[10px] text-muted-foreground">
                <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">Visa</span>
                <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">Mastercard</span>
                <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">American Express</span>
                <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">Apple Pay</span>
                <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">Google Pay</span>
              </div>
            </div>

            {/* Guarantees & Trust Signals */}
            <div className="rounded-xl bg-muted/40 border border-border/50 p-3.5 mb-6 space-y-2 text-xs text-left">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>14-Day Unconditional Money-Back Guarantee</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground text-[11px]">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Bank-grade 256-bit SSL encryption. Cancel anytime in 1 click.</span>
              </div>
            </div>

            {/* Primary Action Button */}
            <div className="space-y-2.5">
              <Button
                onClick={handleCheckout}
                disabled={isLoading}
                className="w-full py-3 text-sm font-bold shadow-lg hover:opacity-95 transition-opacity flex items-center justify-center gap-2 cursor-pointer bg-foreground text-background"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Connecting securely to Stripe...</span>
                  </>
                ) : (
                  <>
                    <span>Proceed to Stripe Checkout</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>

              <p className="text-center text-[10px] text-muted-foreground">
                You will be redirected to the secure Stripe checkout page.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
