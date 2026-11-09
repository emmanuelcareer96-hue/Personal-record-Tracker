import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Zap,
  Sparkles,
  Clock,
  DollarSign,
  CheckSquare,
  Users,
  Calendar,
  Lock,
  Flame,
  Star,
  Check,
  X,
  HelpCircle,
} from "lucide-react";

export const metadata = {
  title: "Personal Records Tracker — All-in-One Daily, Weekly & Monthly Productivity Operating System",
  description:
    "Log tasks, habits, time, money, and journal reflections in under 5 seconds. Get automated daily, weekly, and monthly rollups with zero spreadsheet formulas. Bank-grade PostgreSQL Row Level Security.",
};

const faqItems = [
  {
    q: "What is Personal Records Tracker?",
    a: "Personal Records Tracker is a fast, keyboard-first personal productivity operating system that unifies task tracking, habit streaks, time tracking, expense tracking, and structured journaling into one dashboard with automated daily, weekly, and monthly executive rollups.",
  },
  {
    q: "How do automated rollups work?",
    a: "Every time you log a task, habit, time block, or expense, our background rollup engine deterministically calculates total hours, completion percentages, net cashflow, and habit streaks for the day, week, and month. When you edit or delete a past record, affected rollups recalculate immediately with zero data drift.",
  },
  {
    q: "How does this compare to Notion templates or spreadsheets?",
    a: "Spreadsheets require complex, fragile formulas that break easily, and Notion is notoriously slow on mobile devices. Personal Records Tracker loads instantly, allows keyboard-first logging in under 5 seconds, and handles all mathematical rollups automatically with zero setup required.",
  },
  {
    q: "Is my personal and financial data secure and private?",
    a: "Yes. All data is protected by PostgreSQL Row Level Security (RLS) policies enforced directly at the database engine layer. Your records are strictly inaccessible to anyone else. We do not sell data, track browsing activity, or display advertisements.",
  },
  {
    q: "Can I log records using natural language AI?",
    a: "Yes! Our AI Quick-Add parser allows you to type or paste conversational sentences like 'Worked 2.5h on client pitch, spent $14.50 on lunch, ran 5km' and automatically splits them into distinct time, expense, and habit records in milliseconds.",
  },
  {
    q: "Can I use it with Google Calendar and Apple Calendar?",
    a: "Yes. You get a private, live iCalendar (webcal) feed URL that seamlessly syncs your scheduled tasks and time blocks directly to Google Calendar, Apple Calendar, or Outlook.",
  },
  {
    q: "Can I collaborate with my team or family?",
    a: "Yes. You can create multiple workspaces (Personal, Family, Consulting, Startup) and invite members with role-based permissions (Owner, Admin, Member, Viewer) for shared goals and tracking.",
  },
  {
    q: "Do I need a credit card for the 14-day free trial?",
    a: "No. You can sign up with your email and immediately enjoy full access to all features for 14 days without entering credit card information.",
  },
];

export default function HomePage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqItems.map((item) => ({
      "@type": "Question",
      "name": item.q,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": item.a,
      },
    })),
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground antialiased selection:bg-slate-200 dark:selection:bg-slate-800">
      {/* FAQ Schema for Answer Engine Optimization (AEO) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Navigation Header */}
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 px-6 py-3.5">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight text-lg">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background text-sm font-bold shadow-sm">
              PR
            </span>
            <span>Personal Records</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              href="/pricing"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5"
            >
              Pricing
            </Link>
            <Link
              href="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded-lg bg-foreground text-background text-sm font-medium px-4 py-2 shadow-sm hover:opacity-90 transition-opacity"
            >
              Start Free Trial
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-20 pb-16 md:pt-28 md:pb-24 border-b border-border/40">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" />
          <div className="mx-auto max-w-5xl px-6 text-center relative z-10">
            {/* Pill Banner */}
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 backdrop-blur px-3.5 py-1 text-xs font-medium text-muted-foreground mb-8 shadow-xs">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Automated Daily, Weekly & Monthly Executive Rollups</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl md:text-7xl text-foreground max-w-4xl mx-auto leading-[1.1]">
              Stop juggling 5 broken apps. <br />
              <span className="bg-gradient-to-r from-foreground via-foreground/80 to-foreground/60 bg-clip-text text-transparent">
                Track your life in 5 seconds.
              </span>
            </h1>

            {/* Subheading */}
            <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              The high-speed personal operating system for high-output individuals. Tasks, habits, time, money, and journal reflections — automatically rolled up into executive summaries without maintaining complex spreadsheet formulas.
            </p>

            {/* Action Buttons */}
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
              <Link
                href="/register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-foreground text-background px-7 py-3.5 font-medium shadow-md hover:opacity-90 transition-opacity text-sm"
              >
                Start 14-Day Free Trial <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/pricing"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg border border-border bg-background px-7 py-3.5 font-medium text-foreground hover:bg-muted/50 transition-colors text-sm shadow-xs"
              >
                View Plans & Pricing
              </Link>
            </div>

            {/* Trust and Conversion Indicators */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5 font-medium">
                <Check className="h-3.5 w-3.5 text-emerald-500" /> No credit card required
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <Check className="h-3.5 w-3.5 text-emerald-500" /> 14-day full free trial
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <Check className="h-3.5 w-3.5 text-emerald-500" /> Bank-grade PostgreSQL RLS
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <Check className="h-3.5 w-3.5 text-emerald-500" /> Cancel anytime
              </span>
            </div>

            {/* Interactive Visual Preview / Showcase */}
            <div className="mt-16 mx-auto max-w-4xl rounded-2xl border border-border bg-card/60 backdrop-blur p-4 sm:p-6 shadow-2xl text-left">
              <div className="flex items-center justify-between border-b border-border/60 pb-4 mb-5">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-red-500/80" />
                  <div className="h-3 w-3 rounded-full bg-amber-500/80" />
                  <div className="h-3 w-3 rounded-full bg-emerald-500/80" />
                  <span className="ml-2 text-xs font-medium text-muted-foreground">
                    Personal Records Tracker &bull; Daily View
                  </span>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full font-medium">
                  <Sparkles className="h-3 w-3" /> Live Rollup Computed
                </div>
              </div>

              {/* Mock Dashboard Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6">
                <div className="rounded-xl border border-border/60 bg-background/80 p-3.5">
                  <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <CheckSquare className="h-3.5 w-3.5 text-blue-500" /> Tasks Done
                  </div>
                  <div className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">
                    8 / 10
                  </div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                    80% completion rate
                  </div>
                </div>

                <div className="rounded-xl border border-border/60 bg-background/80 p-3.5">
                  <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-indigo-500" /> Deep Work
                  </div>
                  <div className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">
                    5.2 hrs
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    312 productive minutes
                  </div>
                </div>

                <div className="rounded-xl border border-border/60 bg-background/80 p-3.5">
                  <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <DollarSign className="h-3.5 w-3.5 text-emerald-500" /> Net Cashflow
                  </div>
                  <div className="mt-1.5 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                    +$420.00
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    $550 in &bull; $130 out
                  </div>
                </div>

                <div className="rounded-xl border border-border/60 bg-background/80 p-3.5">
                  <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 text-amber-500" /> Habit Streak
                  </div>
                  <div className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">
                    14 Days
                  </div>
                  <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-0.5">
                    Active streak intact
                  </div>
                </div>
              </div>

              {/* Sample Quick-Add Feed */}
              <div className="space-y-2 border-t border-border/40 pt-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Today&apos;s Verified Records
                </div>
                <div className="flex items-center justify-between rounded-lg bg-background/60 border border-border/40 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-blue-500/10 text-blue-500 font-bold text-[10px]">
                      T
                    </span>
                    <span className="font-medium text-foreground">Ship Q4 Roadmap Strategy Doc</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-background/60 border border-border/40 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-indigo-500/10 text-indigo-500 font-bold text-[10px]">
                      H
                    </span>
                    <span className="font-medium text-foreground">Morning 5km Run & Stretching</span>
                  </div>
                  <span className="text-muted-foreground font-medium">28 mins &bull; 100% target</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-background/60 border border-border/40 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-amber-500/10 text-amber-500 font-bold text-[10px]">
                      M
                    </span>
                    <span className="font-medium text-foreground">Healthy Grocery Supply</span>
                  </div>
                  <span className="text-foreground font-semibold">-$64.50</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* The Problem: Why Traditional Setups Fail */}
        <section className="py-20 border-b border-border/40 bg-muted/20">
          <div className="mx-auto max-w-5xl px-6 text-center">
            <h2 className="text-xs font-semibold tracking-widest text-primary uppercase mb-3">
              The Fundamental Problem
            </h2>
            <h3 className="text-3xl font-bold tracking-tight sm:text-4xl text-foreground">
              Why your current productivity system feels like work
            </h3>
            <p className="mt-4 text-base text-muted-foreground max-w-2xl mx-auto">
              Most productivity tools either demand hours of configuration or trap you into maintaining fragile setups that break the moment your schedule changes.
            </p>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <div className="h-9 w-9 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center mb-4">
                  <X className="h-5 w-5" />
                </div>
                <h4 className="text-base font-semibold text-foreground">Spreadsheets Break</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Accidentally delete a cell, and your monthly sum formulas collapse. Entering data on mobile spreadsheets is clunky and painful.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <div className="h-9 w-9 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center mb-4">
                  <X className="h-5 w-5" />
                </div>
                <h4 className="text-base font-semibold text-foreground">Notion is Slow on Mobile</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Notion templates take 20+ seconds to open, render, and navigate on a smartphone. By the time it loads, you have forgotten what you wanted to log.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <div className="h-9 w-9 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center mb-4">
                  <X className="h-5 w-5" />
                </div>
                <h4 className="text-base font-semibold text-foreground">5 Fragmented Apps</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Using Toggl for time, Habitica for habits, YNAB for money, Todoist for tasks, and Daylio for journaling causes app-switching fatigue and zero unified insights.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Comparison Matrix: Why We Win */}
        <section className="py-20 border-b border-border/40">
          <div className="mx-auto max-w-5xl px-6">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <h2 className="text-xs font-semibold tracking-widest text-primary uppercase mb-3">
                Uncompromising Comparison
              </h2>
              <h3 className="text-3xl font-bold tracking-tight sm:text-4xl text-foreground">
                How Personal Records Tracker compares
              </h3>
              <p className="mt-3 text-sm text-muted-foreground">
                See why high-performance founders and professionals switch to Personal Records Tracker.
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/40 border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">Capability</th>
                    <th className="py-3.5 px-4 font-bold text-foreground bg-primary/5">
                      Personal Records Tracker
                    </th>
                    <th className="py-3.5 px-4 font-medium">Notion Templates</th>
                    <th className="py-3.5 px-4 font-medium">Google Sheets</th>
                    <th className="py-3.5 px-4 font-medium">5 Single Apps</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  <tr>
                    <td className="py-3 px-4 font-medium text-foreground">Logging Speed</td>
                    <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400 bg-primary/5">
                      Under 5 seconds
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">20-40s (slow load)</td>
                    <td className="py-3 px-4 text-muted-foreground">15-30s</td>
                    <td className="py-3 px-4 text-muted-foreground">2-3 minutes total</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium text-foreground">Automated Rollups</td>
                    <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400 bg-primary/5">
                      Instant & Idempotent
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">Fragile relations</td>
                    <td className="py-3 px-4 text-muted-foreground">Manual formulas</td>
                    <td className="py-3 px-4 text-muted-foreground">None (siloed)</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium text-foreground">AI Natural Language</td>
                    <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400 bg-primary/5">
                      Multi-intent split
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">Paid add-on</td>
                    <td className="py-3 px-4 text-muted-foreground">Requires AppSheet</td>
                    <td className="py-3 px-4 text-muted-foreground">Not integrated</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium text-foreground">Data Privacy</td>
                    <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400 bg-primary/5">
                      PostgreSQL RLS
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">Shared workspace</td>
                    <td className="py-3 px-4 text-muted-foreground">Shared link risks</td>
                    <td className="py-3 px-4 text-muted-foreground">5 separate vendors</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium text-foreground">Calendar Integration</td>
                    <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400 bg-primary/5">
                      Live iCal Feed
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">Complex sync setup</td>
                    <td className="py-3 px-4 text-muted-foreground">Manual scripts</td>
                    <td className="py-3 px-4 text-muted-foreground">Varies</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium text-foreground">Pricing</td>
                    <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400 bg-primary/5">
                      $14/mo or $199 Lifetime
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">$10-20/mo + templates</td>
                    <td className="py-3 px-4 text-muted-foreground">Free (hours wasted)</td>
                    <td className="py-3 px-4 text-muted-foreground">$30-60/mo combined</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Core Superpowers */}
        <section className="py-20 border-b border-border/40 bg-muted/10">
          <div className="mx-auto max-w-5xl px-6">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-xs font-semibold tracking-widest text-primary uppercase mb-3">
                Built For Peak Output
              </h2>
              <h3 className="text-3xl font-bold tracking-tight sm:text-4xl text-foreground">
                Engineered for speed, privacy, and absolute clarity
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <Zap className="h-6 w-6 text-amber-500 mb-4" />
                <h4 className="text-lg font-semibold text-foreground">Under 5s Quick-Add</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Keyboard-first shortcuts, prefilled presets, and rapid mobile interface allow you to log records in seconds without breaking your flow state.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <Sparkles className="h-6 w-6 text-indigo-500 mb-4" />
                <h4 className="text-lg font-semibold text-foreground">AI Natural Language</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Type or dictate naturally: &quot;Worked 2.5h on redesign, spent $14.50 on lunch, ran 5km&quot; — our AI parses and splits it into discrete typed records in milliseconds.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <CheckCircle2 className="h-6 w-6 text-emerald-500 mb-4" />
                <h4 className="text-lg font-semibold text-foreground">Idempotent Rollups</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Executive summaries update automatically. Edit a record from 2 weeks ago, and all daily, weekly, and monthly summaries instantly re-sync with mathematical precision.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <Users className="h-6 w-6 text-blue-500 mb-4" />
                <h4 className="text-lg font-semibold text-foreground">Collaborative Workspaces</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Seamlessly toggle between Personal, Family, and Team Workspaces with Role-Based Access Control (Owner, Admin, Member, Viewer).
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <Calendar className="h-6 w-6 text-purple-500 mb-4" />
                <h4 className="text-lg font-semibold text-foreground">Calendar & Webhooks Sync</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Live iCalendar (webcal) feed for Apple and Google Calendar, plus incoming webhooks for Zapier, Make, and Apple Shortcuts automation.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <Lock className="h-6 w-6 text-emerald-500 mb-4" />
                <h4 className="text-lg font-semibold text-foreground">PostgreSQL Row-Level Security</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Zero third-party data tracking. Bank-grade Row Level Security guarantees that only you can access your records, rollups, and workspace files.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Answer Engine & User FAQ (AEO & CRO) */}
        <section className="py-20 border-b border-border/40">
          <div className="mx-auto max-w-4xl px-6">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <h2 className="text-xs font-semibold tracking-widest text-primary uppercase mb-3">
                Frequently Asked Questions
              </h2>
              <h3 className="text-3xl font-bold tracking-tight sm:text-4xl text-foreground">
                Everything you need to know
              </h3>
              <p className="mt-3 text-sm text-muted-foreground">
                Direct answers to common questions about rollups, privacy, pricing, and integrations.
              </p>
            </div>

            <div className="space-y-4">
              {faqItems.map((item, idx) => (
                <details
                  key={idx}
                  className="group rounded-xl border border-border bg-card p-5 shadow-xs transition-all [&_summary::-webkit-details-marker]:hidden"
                >
                  <summary className="flex cursor-pointer items-center justify-between text-base font-semibold text-foreground">
                    <span className="flex items-center gap-2.5">
                      <HelpCircle className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      {item.q}
                    </span>
                    <span className="ml-4 shrink-0 transition duration-300 group-open:-rotate-180 text-muted-foreground">
                      &darr;
                    </span>
                  </summary>
                  <div className="mt-3.5 text-sm text-muted-foreground leading-relaxed pl-6 border-l-2 border-primary/40">
                    {item.a}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing High-Converting CTA Banner */}
        <section className="py-24 bg-gradient-to-b from-card via-card/80 to-background">
          <div className="mx-auto max-w-4xl px-6 text-center space-y-6">
            <div className="inline-flex items-center gap-1.5 text-xs text-amber-500 font-medium bg-amber-500/10 px-3 py-1 rounded-full">
              <Star className="h-3.5 w-3.5 fill-amber-500" />
              <span>Rated 4.9/5 by High-Performance Professionals</span>
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-5xl text-foreground max-w-2xl mx-auto">
              Ready to run your day with effortless executive clarity?
            </h2>
            <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Start your 14-day free trial today. No credit card required. Experience under 5-second logging and automatic rollups immediately.
            </p>
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-foreground text-background px-8 py-3.5 font-medium shadow-lg hover:opacity-90 transition-opacity text-sm"
              >
                Start Free 14-Day Trial <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/pricing"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg border border-border bg-background px-8 py-3.5 font-medium text-foreground hover:bg-muted/50 transition-colors text-sm shadow-xs"
              >
                Explore Pricing & Lifetime License
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Trust & Compliance Footer */}
      <footer className="border-t border-border/40 py-12 bg-background text-xs text-muted-foreground">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-foreground text-background text-xs font-bold">
              PR
            </span>
            <span>Personal Records Tracker</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/pricing" className="hover:text-foreground transition-colors">
              Pricing & Plans
            </Link>
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              Terms of Service
            </Link>
            <Link href="/llms.txt" className="hover:text-foreground transition-colors">
              LLMs Context (/llms.txt)
            </Link>
          </div>

          <p className="text-center sm:text-right">
            &copy; {new Date().getFullYear()} Personal Records Tracker. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
