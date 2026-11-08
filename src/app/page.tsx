import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Zap } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border/40 px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-2 font-semibold tracking-tight text-lg">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-background text-sm font-bold">
              PR
            </span>
            Personal Records
          </div>
          <div className="flex items-center gap-3">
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

      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-6 py-24 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground mb-6">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Fast, deterministic rollups across daily, weekly, and monthly periods
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl text-foreground max-w-3xl mx-auto">
            Log in seconds. <br className="hidden sm:inline" />
            Review your life with clarity.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            A fast, keyboard-first tracker for your tasks, habits, time, finances, and journal. Automatic rollups, strict row-level security, and zero dashboard clutter.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/today"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-foreground text-background px-6 py-3 font-medium shadow hover:opacity-90 transition-opacity"
            >
              Open Daily View <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-md border border-border bg-background px-6 py-3 font-medium text-foreground hover:bg-muted/50 transition-colors"
            >
              Create free account
            </Link>
          </div>
        </section>

        <section className="border-t border-border/40 bg-muted/20 py-16">
          <div className="mx-auto max-w-5xl px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
              <Zap className="h-6 w-6 text-amber-500 mb-3" />
              <h3 className="text-base font-semibold text-foreground">Under 5s Quick-Add</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Optimized for rapid mobile and keyboard logging. Capture tasks, habits, time, cashflow, and journal reflections without friction.
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
              <CheckCircle2 className="h-6 w-6 text-emerald-500 mb-3" />
              <h3 className="text-base font-semibold text-foreground">Idempotent Rollups</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Automated database rollups compute exact totals and averages. Editing past records automatically recalibrates summaries without data drift.
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
              <ShieldCheck className="h-6 w-6 text-blue-500 mb-3" />
              <h3 className="text-base font-semibold text-foreground">Strict Isolation</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Multi-tenant architecture powered by PostgreSQL Row Level Security (RLS) ensures absolute data privacy per user.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/40 py-8 text-center text-xs text-muted-foreground space-y-2">
        <div className="flex items-center justify-center gap-4">
          <Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
          <span>&bull;</span>
          <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
          <span>&bull;</span>
          <Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link>
        </div>
        <p>Personal Records Tracker &bull; Production Next.js + Supabase Stack</p>
      </footer>
    </div>
  );
}
