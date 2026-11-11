"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, CalendarRange, Calendar, Plus, MoreHorizontal } from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface MobileNavProps {
  onOpenQuickAdd?: () => void;
}

export function MobileNav({ onOpenQuickAdd }: MobileNavProps) {
  const pathname = usePathname();

  const isMoreActive =
    pathname === "/records" || pathname === "/settings" || pathname === "/export";

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t border-border bg-background/95 backdrop-blur px-2 safe-bottom"
    >
      <Link
        href="/today"
        prefetch={true}
        className={twMerge(
          clsx(
            "flex flex-col items-center justify-center gap-1 w-14 py-1 text-[10px] font-medium transition-colors",
            pathname === "/today"
              ? "text-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground"
          )
        )}
      >
        <CalendarDays className="h-5 w-5" />
        <span>Today</span>
      </Link>

      <Link
        href="/week"
        prefetch={true}
        className={twMerge(
          clsx(
            "flex flex-col items-center justify-center gap-1 w-14 py-1 text-[10px] font-medium transition-colors",
            pathname === "/week"
              ? "text-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground"
          )
        )}
      >
        <CalendarRange className="h-5 w-5" />
        <span>Week</span>
      </Link>

      {/* Prominent Quick-Add trigger button */}
      <button
        onClick={onOpenQuickAdd}
        aria-label="Quick Add Record"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-foreground text-background shadow-md active:scale-95 transition-transform -mt-3"
      >
        <Plus className="h-6 w-6 stroke-[2.5]" />
      </button>

      <Link
        href="/month"
        prefetch={true}
        className={twMerge(
          clsx(
            "flex flex-col items-center justify-center gap-1 w-14 py-1 text-[10px] font-medium transition-colors",
            pathname === "/month"
              ? "text-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground"
          )
        )}
      >
        <Calendar className="h-5 w-5" />
        <span>Month</span>
      </Link>

      <Link
        href="/settings"
        prefetch={true}
        className={twMerge(
          clsx(
            "flex flex-col items-center justify-center gap-1 w-14 py-1 text-[10px] font-medium transition-colors",
            isMoreActive
              ? "text-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground"
          )
        )}
      >
        <MoreHorizontal className="h-5 w-5" />
        <span>More</span>
      </Link>
    </nav>
  );
}
