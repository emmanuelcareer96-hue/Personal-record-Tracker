"use client";

import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Globe,
  Loader2,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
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
  const [selectedProvider, setSelectedProvider] = useState<"stripe" | "lemonsqueezy">("stripe");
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
        body: JSON.stringify({ planId, provider: selectedProvider }),
      });

      if (res.status === 401) {
        // Not logged in -> redirect to register with chosen plan & provider
        router.push(`/register?plan=${planId}&provider=${selectedProvider}`);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create checkout session");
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

      {/* High-Converting, Secure Checkout Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in-50"
            onClick={() => !isLoading && setIsOpen(false)}
          />

          {/* Modal Container */}
          <div className="relative z-50 w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl transition-all animate-in zoom-in-95 duration-150 text-foreground">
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
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                <Sparkles className="h-3 w-3" />
                <span>Secure 256-Bit SSL Checkout</span>
              </div>
              <h3 className="text-xl font-bold tracking-tight text-foreground">
                Complete your upgrade
              </h3>
              <p className="text-xs text-muted-foreground">
                You are subscribing to{" "}
                <span className="font-semibold text-foreground">{currentPlan.title}</span> for{" "}
                <span className="font-semibold text-foreground">{currentPlan.price}</span>{" "}
                {currentPlan.period}.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive font-medium">
                {errorMsg}
              </div>
            )}

            {/* Gateway Selection Cards */}
            <div className="space-y-3 mb-6">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Select your preferred payment gateway:
              </p>

              {/* Stripe Option */}
              <div
                onClick={() => setSelectedProvider("stripe")}
                className={`relative flex items-center justify-between rounded-xl border p-4 cursor-pointer transition-all ${
                  selectedProvider === "stripe"
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border bg-background/50 hover:bg-muted/40"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500 shrink-0 mt-0.5">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">Stripe</span>
                      <span className="rounded bg-indigo-500/10 text-indigo-500 text-[10px] font-semibold px-2 py-0.5">
                        Recommended
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Credit / Debit Cards, Apple Pay, Google Pay
                    </p>
                    <div className="flex items-center gap-1.5 mt-2 text-[10px] text-muted-foreground">
                      <span className="font-medium text-foreground">Cards accepted:</span> Visa, Mastercard, Amex, Discover
                    </div>
                  </div>
                </div>

                <div className="shrink-0 pl-2">
                  <div
                    className={`h-5 w-5 rounded-full border flex items-center justify-center ${
                      selectedProvider === "stripe"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/30"
                    }`}
                  >
                    {selectedProvider === "stripe" && <CheckCircle2 className="h-3.5 w-3.5" />}
                  </div>
                </div>
              </div>

              {/* Lemon Squeezy Option */}
              <div
                onClick={() => setSelectedProvider("lemonsqueezy")}
                className={`relative flex items-center justify-between rounded-xl border p-4 cursor-pointer transition-all ${
                  selectedProvider === "lemonsqueezy"
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border bg-background/50 hover:bg-muted/40"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500 shrink-0 mt-0.5">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">Lemon Squeezy</span>
                      <span className="rounded bg-amber-500/10 text-amber-500 text-[10px] font-semibold px-2 py-0.5">
                        Global Tax & PayPal
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      PayPal, Local European/Global Payment Methods, Tax/VAT handling
                    </p>
                    <div className="flex items-center gap-1.5 mt-2 text-[10px] text-muted-foreground">
                      <span className="font-medium text-foreground">Best for:</span> PayPal users & international VAT compliance
                    </div>
                  </div>
                </div>

                <div className="shrink-0 pl-2">
                  <div
                    className={`h-5 w-5 rounded-full border flex items-center justify-center ${
                      selectedProvider === "lemonsqueezy"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/30"
                    }`}
                  >
                    {selectedProvider === "lemonsqueezy" && <CheckCircle2 className="h-3.5 w-3.5" />}
                  </div>
                </div>
              </div>
            </div>

            {/* Guarantees & Trust Signals */}
            <div className="rounded-xl bg-muted/40 border border-border/50 p-3 mb-6 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>14-Day Unconditional Money-Back Guarantee</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground text-[11px]">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>No hidden fees. End-to-end encrypted checkout hosted directly by the provider.</span>
              </div>
            </div>

            {/* Primary Action Button */}
            <div className="space-y-2.5">
              <Button
                onClick={handleCheckout}
                disabled={isLoading}
                className="w-full py-3 text-sm font-bold shadow-lg hover:opacity-95 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Connecting securely to {selectedProvider === "stripe" ? "Stripe" : "Lemon Squeezy"}...</span>
                  </>
                ) : (
                  <>
                    <span>Proceed to Secure Checkout</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>

              <p className="text-center text-[10px] text-muted-foreground">
                By clicking proceed, you will be redirected to the secure hosted checkout page.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
