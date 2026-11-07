"use client";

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
} from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface SidebarProps {
  onOpenQuickAdd?: () => void;
}

const navItems = [
  { href: "/today", label: "Today", icon: CalendarDays },
  { href: "/week", label: "This Week", icon: CalendarRange },
  { href: "/month", label: "Monthly Heatmap", icon: Calendar },
  { href: "/records", label: "All Records", icon: ListTodo },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/export", label: "Export CSV", icon: Download },
];

export function Sidebar({ onOpenQuickAdd }: SidebarProps) {
  const pathname = usePathname();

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

      <div className="mt-auto pt-4 border-t border-border/50 text-[11px] text-muted-foreground px-2">
        Personal Records v1.0
      </div>
    </aside>
  );
}
