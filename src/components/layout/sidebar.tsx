"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CalendarRange,
  Calendar,
  ListTodo,
  Settings,
  Download,
  PlusCircle,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface SidebarProps {
  onOpenQuickAdd?: () => void;
  subscriptionStatus?: string | null;
  trialEndsAt?: string | null;
}

const navItems = [
  { href: "/today", label: "Today", icon: CalendarDays },
  { href: "/week", label: "This Week", icon: CalendarRange },
  { href: "/month", label: "Monthly Heatmap", icon: Calendar },
  { href: "/records", label: "All Records", icon: ListTodo },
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
      <div className="flex items-center gap-2.5 px-3 py-2 mb-6">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-background font-bold text-sm tracking-tight">
          PR
        </span>
        <span className="font-semibold text-sm tracking-tight text-foreground">
          Personal Records
        </span>
      </div>

      <div className="mb-6 px-1">
        <button
          onClick={onOpenQuickAdd}
          className="flex w-full items-center justify-between gap-2 rounded-lg bg-foreground text-background px-3.5 py-2.5 text-xs font-medium shadow-sm hover:opacity-90 transition-opacity"
        >
          <span className="inline-flex items-center gap-2">
            <PlusCircle className="h-4 w-4" />
            Quick Add
          </span>
          <kbd className="hidden lg:inline-flex items-center rounded border border-background/20 bg-background/10 px-1.5 py-0.5 text-[10px] font-mono">
            Q
          </kbd>
        </button>
      </div>

      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={twMerge(
                clsx(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors",
                  isActive
                    ? "bg-secondary text-foreground font-semibold"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Trial / Subscription Status Card */}
      <div className="mt-auto pt-4">
        {subscriptionStatus === "active" ? (
          <div className="mb-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            Pro Plan Active
          </div>
        ) : (
          <div className="mb-3 rounded-lg border border-border/80 bg-muted/40 p-3 space-y-2 text-left">
            <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-amber-500" />
                14-Day Free Trial
              </span>
              <span className="text-[10px] text-muted-foreground">{daysRemaining}d left</span>
            </div>
            <div className="w-full bg-border rounded-full h-1 overflow-hidden">
              <div
                className="bg-foreground h-1 rounded-full"
                style={{ width: `${Math.min(100, Math.max(10, ((14 - daysRemaining) / 14) * 100))}%` }}
              />
            </div>
            <Link
              href="/pricing"
              className="inline-flex items-center justify-center w-full rounded-md bg-foreground text-background text-[11px] font-semibold py-1 hover:opacity-90 transition-opacity"
            >
              Upgrade to Pro
            </Link>
          </div>
        )}

        <div className="border-t border-border/50 pt-2 text-[11px] text-muted-foreground px-1 flex items-center justify-between">
          <span>Personal Records</span>
          <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
        </div>
      </div>
    </aside>
  );
}
