"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CalendarRange,
  Calendar,
  ListTodo,
  Target,
  Settings,
  Download,
  PlusCircle,
  Sparkles,
  ShieldCheck,
  Users,
  Webhook,
} from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { WorkspaceSwitcher } from "@/components/workspaces/workspace-switcher";

interface SidebarProps {
  onOpenQuickAdd?: () => void;
  subscriptionStatus?: string | null;
  trialEndsAt?: string | null;
}

const navItems = [
  { href: "/today", label: "Today", icon: CalendarDays },
  { href: "/goals", label: "2027 Goals", icon: Target, isPremium: true },
  { href: "/week", label: "This Week", icon: CalendarRange },
  { href: "/month", label: "Monthly Heatmap", icon: Calendar },
  { href: "/records", label: "All Records", icon: ListTodo },
  { href: "/settings/workspaces", label: "Workspaces", icon: Users },
  { href: "/settings/integrations", label: "Integrations & API", icon: Webhook },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/export", label: "Export CSV", icon: Download },
];

export function Sidebar({
  onOpenQuickAdd,
  subscriptionStatus = "trialing",
  trialEndsAt,
}: SidebarProps) {
  const pathname = usePathname();

  const [daysRemaining, setDaysRemaining] = React.useState(14);

  React.useEffect(() => {
    if (!trialEndsAt) return;
    const diff = new Date(trialEndsAt).getTime() - Date.now();
    setDaysRemaining(Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24))));
  }, [trialEndsAt]);

  return (
    <aside className="hidden md:flex flex-col w-64 border-r border-border bg-card p-4 shrink-0 min-h-screen">
      <div className="flex items-center gap-2.5 px-3 py-2 mb-4">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-background font-bold text-sm tracking-tight">
          PR
        </span>
        <span className="font-semibold text-sm tracking-tight text-foreground">
          Personal Records
        </span>
      </div>

      {/* Workspace Switcher */}
      <WorkspaceSwitcher />

      {/* Quick Add Buttons */}
      <div className="px-3 mb-4 space-y-2">
        <button
          onClick={onOpenQuickAdd}
          className="flex items-center justify-center gap-2 w-full py-2 px-3 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Quick Log</span>
        </button>
        <button
          onClick={() => window.dispatchEvent(new CustomEvent("openAiQuickAdd"))}
          className="flex items-center justify-center gap-2 w-full py-2 px-3 text-xs font-semibold rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white transition-all shadow-xs cursor-pointer active:scale-95"
          title="Natural language multi-record parser"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>AI Quick-Add</span>
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== "/today" && pathname.startsWith(item.href) && item.href !== "/settings");
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              className={twMerge(
                clsx(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors",
                  isActive
                    ? "bg-accent text-accent-foreground font-semibold"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              {"isPremium" in item && item.isPremium && (
                <span className="ml-auto text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  PRO
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* 14-Day Free Trial Progress Card */}
      {subscriptionStatus === "trialing" && (
        <div className="p-3 bg-muted/60 border border-border rounded-xl space-y-2 mb-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Free Trial
            </span>
            <span className="text-muted-foreground font-mono text-[11px]">
              {daysRemaining} {daysRemaining === 1 ? "day" : "days"} left
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-border rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-amber-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(5, (daysRemaining / 14) * 100))}%` }}
            />
          </div>

          <Link
            href="/pricing"
            className="block text-center w-full py-1.5 text-[11px] font-semibold rounded-lg bg-foreground text-background hover:opacity-90 transition-opacity"
          >
            Upgrade Plan
          </Link>
        </div>
      )}

      {/* Active Subscriber Badge */}
      {subscriptionStatus === "active" && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2 mb-4 text-xs text-emerald-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-medium">Active Member</span>
        </div>
      )}

      <div className="border-t border-border pt-4 px-3 text-[11px] text-muted-foreground flex justify-between">
        <span>Personal Records</span>
        <div className="flex gap-2">
          <Link href="/privacy" className="hover:underline">Privacy</Link>
          <span>&bull;</span>
          <Link href="/terms" className="hover:underline">Terms</Link>
        </div>
      </div>
    </aside>
  );
}
