"use client";

import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Globe, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  planId: "solo_monthly" | "founder_annual" | "lifetime";
  planName?: string;
  popular?: boolean;
}

export function CheckoutButton({ planId, popular }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState<string | null>(null);

  const handleCheckout = async (provider: "stripe" | "lemonsqueezy") => {
    setIsLoading(provider);

    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, provider }),
      });

      if (res.status === 401) {
        // Not logged in -> redirect to register with plan
        router.push(`/register?plan=${planId}&provider=${provider}`);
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
      alert(err.message || "Checkout could not be initialized");
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <div className="relative">
      <Button
        variant={popular ? "default" : "outline"}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-xs font-semibold py-2.5 flex items-center justify-center gap-1.5"
      >
        <span>Choose Payment Method</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 right-0 bottom-full mb-2 z-50 bg-popover border border-border rounded-xl shadow-xl p-2 space-y-1.5 animate-in fade-in-50 duration-100">
            <p className="text-[11px] font-semibold text-muted-foreground px-2 pt-1 uppercase tracking-wider">
              Select Payment Gateway:
            </p>

            <button
              onClick={() => handleCheckout("stripe")}
              disabled={isLoading !== null}
              className="w-full flex items-center justify-between p-2 rounded-lg bg-muted/50 hover:bg-muted text-xs transition-colors"
            >
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-indigo-500" />
                <div className="text-left">
                  <p className="font-semibold text-foreground">Stripe</p>
                  <p className="text-[10px] text-muted-foreground">Credit Card, Apple Pay, Google Pay</p>
                </div>
              </div>
              {isLoading === "stripe" && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
            </button>

            <button
              onClick={() => handleCheckout("lemonsqueezy")}
              disabled={isLoading !== null}
              className="w-full flex items-center justify-between p-2 rounded-lg bg-muted/50 hover:bg-muted text-xs transition-colors"
            >
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-amber-500" />
                <div className="text-left">
                  <p className="font-semibold text-foreground">Lemon Squeezy</p>
                  <p className="text-[10px] text-muted-foreground">PayPal, Global Tax / VAT handling</p>
                </div>
              </div>
              {isLoading === "lemonsqueezy" && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
