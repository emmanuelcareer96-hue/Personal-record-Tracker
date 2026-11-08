"use client";

import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { UserMenu } from "./user-menu";
import { Button } from "@/components/ui/button";
import { AiQuickAddModal } from "@/components/dashboard/ai-quick-add-modal";

interface HeaderProps {
  email?: string | null;
  timezone?: string;
  onOpenQuickAdd?: () => void;
  currentWorkspaceId?: string | null;
}

const pageTitles: { [key: string]: string } = {
  "/today": "Daily Overview",
  "/week": "Weekly Summary",
  "/month": "Monthly Heatmap",
  "/records": "All Records",
  "/settings": "Settings & Categories",
  "/settings/workspaces": "Workspaces & Collaboration",
  "/settings/integrations": "Calendar & Webhooks",
  "/export": "Export Data",
};

export function Header({ email, timezone, onOpenQuickAdd, currentWorkspaceId }: HeaderProps) {
  const pathname = usePathname();
  const title = pageTitles[pathname] || "Dashboard";

  return (
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-border bg-background/95 backdrop-blur px-4 sm:px-6">
      <div className="flex items-center gap-2">
        <span className="flex md:hidden h-6 w-6 items-center justify-center rounded bg-foreground text-background font-bold text-xs mr-1">
          PR
        </span>
        <h1 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2.5">
        <AiQuickAddModal currentWorkspaceId={currentWorkspaceId} />
        <Button
          size="sm"
          onClick={onOpenQuickAdd}
          className="hidden sm:inline-flex gap-1.5 h-8 text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Quick Log</span>
        </Button>
        <UserMenu email={email} timezone={timezone} />
      </div>
    </header>
  );
}
