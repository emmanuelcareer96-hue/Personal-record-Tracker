import Link from "next/link";
import {
  Sparkles,
  Lock,
  ArrowRight,
  Clock,
  Volume2,
  TrendingUp,
  BookOpen,
  CalendarDays,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

export const metadata = {
  title: "Premium Module: 2027 Goals Command Center",
  description: "Unlock the 2027 Goals Command Center on Personal Records Tracker.",
};

const featureList = [
  {
    icon: Clock,
    title: "Timeblock Timetable & Live Countdown",
    description: "Every goal broken into Year → Quarter → Month → Week → Day → Timeblock with live countdowns and one-tap tracking.",
  },
  {
    icon: Volume2,
    title: "Multi-Tier Alarms & Spoken Voice-Over",
    description: "Gentle pre-alerts, start alerts, loud repeating strong alarms, and live voice coaches that keep you on track.",
  },
  {
    icon: TrendingUp,
    title: "Deterministic Carry-Over Engine",
    description: "Unmet daily prospecting, chapters, and hours automatically roll into tomorrow's target with backlog warnings.",
  },
  {
    icon: CalendarDays,
    title: "52-Week Pipeline & Rank Ladder",
    description: "Pure activity prospecting targets, 41 teams builder (738 downlines), and rank deadline tracking from FD to Emerald Director.",
  },
  {
    icon: BookOpen,
    title: "Spiritual, Health & Material Hubs",
    description: "1,189 Bible chapters reader, 365 prayer hours log, 4 books tracker, check-up checklists, and event planners.",
  },
  {
    icon: ShieldCheck,
    title: "Automated Reviews & Accountability",
    description: "Daily, weekly, monthly, quarterly, and annual review engines with one-tap approved reports for your sponsors and mentors.",
  },
];

export default function GoalsLockedPage() {
  return (
    <div className="min-h-screen bg-background flex-1 p-4 md:p-8 max-w-5xl mx-auto space-y-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-card to-background p-6 md:p-10 shadow-2xl">
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold w-fit mb-4 border border-amber-500/30">
          <Sparkles className="w-3.5 h-3.5" />
          <span>PREMIUM OPERATING SYSTEM MODULE</span>
        </div>

        <h1 className="text-3xl md:text-5xl font-black tracking-tight text-foreground mb-4">
          2027 Goals Command Center
        </h1>
        <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed mb-8">
          A high-performance execution engine designed to automate, strictly track, and escalate every single goal in your annual plan with zero missed days.
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition shadow-lg shadow-primary/25"
          >
            <span>Upgrade to Premium</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/today"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-border bg-card text-foreground font-medium hover:bg-muted transition"
          >
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>

      {/* Feature Highlights Grid */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Lock className="w-5 h-5 text-amber-400" />
          <span>What You Unlock With Goals Command Center</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {featureList.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-xl border border-border bg-card/60 hover:bg-card transition flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-1.5">{item.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-border/50 flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Included in Premium & Owner tiers</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
