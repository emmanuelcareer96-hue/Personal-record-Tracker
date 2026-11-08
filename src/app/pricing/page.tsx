import Link from "next/link";
import { ArrowLeft, Check, Sparkles, Shield, Zap, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Pricing & Plans | Personal Records Tracker",
  description: "Simple, transparent pricing for Personal Records Tracker. Start your 14-day free trial today.",
};

export default function PricingPage() {
  const tiers = [
    {
      name: "Solo Monthly",
      id: "solo-monthly",
      price: "$14",
      period: "/ month",
      description: "Full access for high-output individuals tracking daily execution.",
      features: [
        "Unlimited records across all 5 categories",
        "Deterministic daily, weekly & monthly rollups",
        "Weekly Monday morning email digest",
        "Monthly 1st-of-month rollup email digest",
        "Instant RFC 4180 CSV data export",
        "Strict PostgreSQL Row-Level Security",
        "14-day full free trial, no card required",
      ],
      ctaText: "Start 14-Day Free Trial",
      href: "/register",
      popular: false,
    },
    {
      name: "Founder Annual",
      id: "founder-annual",
      price: "$99",
      period: "/ year",
      savings: "Save 41% ($8.25/mo)",
      description: "Our most popular plan. Save $69 annually with 14-day money-back guarantee.",
      features: [
        "Everything in Solo Monthly",
        "Priority email & roadmap feedback support",
        "41% discount locked in for life",
        "Early access to multi-device sync updates",
        "Automatic database rollup recomputation",
        "14-day full money-back guarantee",
      ],
      ctaText: "Get Founder Access",
      href: "/register",
      popular: true,
    },
    {
      name: "Lifetime License",
      id: "lifetime",
      price: "$199",
      period: "one-time",
      savings: "Pay once, use forever",
      description: "For builders who dislike recurring software subscriptions.",
      features: [
        "Lifetime access to all current & future features",
        "Zero recurring charges forever",
        "Unlimited records, rollups & email digests",
        "Full CSV export and account portability",
        "Direct founder email channel",
        "14-day unconditional money-back guarantee",
      ],
      ctaText: "Claim Lifetime License",
      href: "/register",
      popular: false,
    },
  ];

  const faqs = [
    {
      q: "Do I need a credit card to start the trial?",
      a: "No. You can create an account and immediately track your tasks, habits, time, money, and journal for 14 days without entering credit card details.",
    },
    {
      q: "What happens when my trial ends?",
      a: "You will be prompted to choose a plan (Monthly, Annual, or Lifetime). If you choose not to subscribe, your existing records remain safely stored and you can export them to CSV anytime.",
    },
    {
      q: "Can I export my data if I decide to cancel?",
      a: "Yes! You can download your full record dataset in standard CSV format at any time with a single click.",
    },
    {
      q: "What payment methods are supported?",
      a: "We support major credit/debit cards (Visa, Mastercard, American Express), Apple Pay, Google Pay, and PayPal via our merchant processor.",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border/40 px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded-md bg-foreground text-background text-sm font-medium px-4 py-1.5 shadow-sm hover:opacity-90 transition-opacity"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-5xl px-6 py-16">
        <div className="text-center space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Simple, honest pricing &bull; 14-day free trial on all accounts
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
            Invest in clarity. Track what matters.
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            One clean workspace for your habits, time, cashflow, and reflections. Deterministic rollups that never lie.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch mb-20">
          {tiers.map((tier) => (
            <div
              key={tier.id}
              className={`relative flex flex-col rounded-xl border p-6 shadow-sm transition-all text-left ${
                tier.popular
                  ? "border-foreground bg-card ring-2 ring-foreground/20 shadow-md"
                  : "border-border bg-card/60"
              }`}
            >
              {tier.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-foreground px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-background">
                  Most Popular
                </div>
              )}

              <div className="mb-5">
                <h3 className="text-lg font-bold text-foreground">{tier.name}</h3>
                <p className="text-xs text-muted-foreground mt-1 min-h-[32px]">{tier.description}</p>
              </div>

              <div className="mb-6 flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold tracking-tight text-foreground">{tier.price}</span>
                <span className="text-xs text-muted-foreground font-medium">{tier.period}</span>
                {tier.savings && (
                  <span className="ml-auto inline-block rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {tier.savings}
                  </span>
                )}
              </div>

              <ul className="space-y-3 text-xs text-foreground/90 mb-8 flex-1">
                {tier.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-border/40">
                <Link href={tier.href} className="w-full block">
                  <Button
                    variant={tier.popular ? "default" : "outline"}
                    className="w-full text-xs font-semibold py-2.5"
                  >
                    {tier.ctaText}
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Guarantees */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-8 border-y border-border/50 text-center mb-16">
          <div className="flex flex-col items-center p-3">
            <Shield className="h-5 w-5 text-emerald-500 mb-2" />
            <h4 className="text-sm font-semibold text-foreground">Zero Risk Guarantee</h4>
            <p className="text-xs text-muted-foreground mt-1">14-day trial & money-back guarantee.</p>
          </div>
          <div className="flex flex-col items-center p-3">
            <Zap className="h-5 w-5 text-amber-500 mb-2" />
            <h4 className="text-sm font-semibold text-foreground">No Lock-in</h4>
            <p className="text-xs text-muted-foreground mt-1">Export full CSV data with one click anytime.</p>
          </div>
          <div className="flex flex-col items-center p-3">
            <Sparkles className="h-5 w-5 text-blue-500 mb-2" />
            <h4 className="text-sm font-semibold text-foreground">Strict Privacy</h4>
            <p className="text-xs text-muted-foreground mt-1">Isolated by PostgreSQL RLS. Never monetized.</p>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="text-center space-y-2 mb-8">
            <h2 className="text-2xl font-bold flex items-center justify-center gap-2">
              <HelpCircle className="h-5 w-5 text-muted-foreground" />
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div key={idx} className="rounded-lg border border-border bg-card p-5 text-left space-y-2">
                <h4 className="text-sm font-semibold text-foreground">{faq.q}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="border-t border-border/40 py-8 text-center text-xs text-muted-foreground space-y-2">
        <div className="flex items-center justify-center gap-4">
          <Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
          <span>&bull;</span>
          <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
          <span>&bull;</span>
          <Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link>
        </div>
        <p>Personal Records Tracker &bull; Built for High Agency Individuals</p>
      </footer>
    </div>
  );
}
