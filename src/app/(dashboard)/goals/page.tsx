import { requireGoalsEntitlement } from "@/lib/goals/entitlements";
import Link from "next/link";
import {
  Compass,
  CalendarCheck,
  Target,
  Sparkles,
  CheckCircle,
} from "lucide-react";

export const metadata = {
  title: "2027 Goals Command Center — Today Command Screen",
  description: "Automated, strictly tracked daily execution operating system.",
};

export default async function GoalsRootPage() {
  const { role } = await requireGoalsEntitlement();

  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Status & Tier Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/20 text-amber-400 font-bold text-xs">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs uppercase tracking-wider font-bold text-amber-400">
              {role === "owner" ? "Owner Access (Permanent)" : "Premium Activated"}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
            2027 Goals Command Center
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
            1 January 2027 – 31 December 2027 • Emmanuel Olusola Ayobami (Emerald Director Plan)
          </p>
        </div>

        {/* Quick Hub Navigation Links */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/goals/plan"
            className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition flex items-center gap-1.5"
          >
            <Compass className="w-3.5 h-3.5 text-indigo-400" />
            <span>Master Plan</span>
          </Link>
          <Link
            href="/goals/business"
            className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition flex items-center gap-1.5"
          >
            <Target className="w-3.5 h-3.5 text-emerald-400" />
            <span>Prospects & Teams</span>
          </Link>
          <Link
            href="/goals/calendar"
            className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition flex items-center gap-1.5"
          >
            <CalendarCheck className="w-3.5 h-3.5 text-blue-400" />
            <span>Timetable</span>
          </Link>
        </div>
      </div>

      {/* Hero Overview Card */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-border bg-card/60 space-y-1">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Prospecting Activity</span>
          <div className="text-2xl font-black text-foreground">0 / 2,214</div>
          <p className="text-xs text-muted-foreground">54 in Jan • 14/wk • 2/day</p>
        </div>
        <div className="p-5 rounded-xl border border-border bg-card/60 space-y-1">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Teams Built</span>
          <div className="text-2xl font-black text-foreground">0 / 41</div>
          <p className="text-xs text-muted-foreground">738 downlines • 1 in Jan</p>
        </div>
        <div className="p-5 rounded-xl border border-border bg-card/60 space-y-1">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Financial Goal</span>
          <div className="text-2xl font-black text-foreground">$0 / $70,500</div>
          <p className="text-xs text-muted-foreground">$2,000 target in Jan</p>
        </div>
        <div className="p-5 rounded-xl border border-border bg-card/60 space-y-1">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Bible & Prayer</span>
          <div className="text-2xl font-black text-foreground">0 / 1,189 ch</div>
          <p className="text-xs text-muted-foreground">0 / 365 prayer hours</p>
        </div>
      </div>

      {/* Milestone 1 Ready Banner */}
      <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-400">
            <CheckCircle className="w-4 h-4" />
            <span>Milestone 1 Verified: Security & Entitlement Architecture Active</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Server-side RLS enforcement, PostgreSQL entitlement evaluation function, and owner promotion scripts are now active.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20">
          Entitlement Verified
        </span>
      </div>
    </div>
  );
}
