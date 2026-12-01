"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clock,
  Briefcase,
  DollarSign,
  BookOpen,
  HeartPulse,
  Gift,
  CalendarDays,
  Bell,
  FileCheck2,
  BarChart3,
  Wand2,
  ShieldCheck,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/goals", label: "Today", icon: Clock },
  { href: "/goals/business", label: "Business", icon: Briefcase },
  { href: "/goals/finance", label: "Finance", icon: DollarSign },
  { href: "/goals/spiritual", label: "Spiritual", icon: BookOpen },
  { href: "/goals/health", label: "Health", icon: HeartPulse },
  { href: "/goals/material", label: "Material & Event", icon: Gift },
  { href: "/goals/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/goals/reviews", label: "Reviews", icon: FileCheck2 },
  { href: "/goals/insights", label: "Insights", icon: BarChart3 },
  { href: "/goals/builder", label: "Plan Builder", icon: Wand2 },
  { href: "/goals/alarms", label: "Alarms", icon: Bell },
  { href: "/goals/admin", label: "Admin", icon: ShieldCheck },
];

export function GoalsNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap items-center gap-1.5 pb-4 border-b border-border overflow-x-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/goals"
            ? pathname === "/goals"
            : pathname?.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap ${
              isActive
                ? "bg-indigo-600 text-white shadow-sm"
                : "border border-border bg-card/70 text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
