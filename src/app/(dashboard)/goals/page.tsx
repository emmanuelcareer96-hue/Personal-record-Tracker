import { requireGoalsEntitlement } from "@/lib/goals/entitlements";
import Link from "next/link";
import {
  Compass,
  CalendarCheck,
  Target,
  Sparkles,
  Bell,
} from "lucide-react";
import { TodayCommandScreen } from "@/components/goals/today/today-command-screen";
import { NotificationAlarmProvider } from "@/components/goals/notifications/notification-alarm-provider";

export const metadata = {
  title: "2027 Goals Command Center — Today Command Screen",
  description: "Automated, strictly tracked daily execution operating system.",
};

export default async function GoalsRootPage() {
  const { user, role } = await requireGoalsEntitlement();
  if (!user) return null;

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
          <Link
            href="/goals/alarms"
            className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition flex items-center gap-1.5"
          >
            <Bell className="w-3.5 h-3.5 text-amber-400" />
            <span>Alarms & Voice</span>
          </Link>
        </div>
      </div>

      {/* Main Today Command Screen Engine wrapped with Alarm Provider */}
      <NotificationAlarmProvider>
        <TodayCommandScreen userId={user.id} userRole={role} />
      </NotificationAlarmProvider>
    </div>
  );
}
