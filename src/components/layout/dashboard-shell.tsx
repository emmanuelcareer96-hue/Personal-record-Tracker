"use client";

import * as React from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { MobileNav } from "./mobile-nav";
import { QuickAddModal } from "@/components/quick-add/quick-add-modal";

interface DashboardShellProps {
  children: React.ReactNode;
  user: {
    email?: string | null;
  };
  profile?: {
    timezone?: string;
    subscription_status?: string | null;
    trial_ends_at?: string | null;
  } | null;
}

export const QuickAddContext = React.createContext<{
  isOpen: boolean;
  openQuickAdd: () => void;
  closeQuickAdd: () => void;
}>({
  isOpen: false,
  openQuickAdd: () => {},
  closeQuickAdd: () => {},
});

export function DashboardShell({
  children,
  user,
  profile,
}: DashboardShellProps) {
  const [isQuickAddOpen, setIsQuickAddOpen] = React.useState(false);

  const openQuickAdd = React.useCallback(() => setIsQuickAddOpen(true), []);
  const closeQuickAdd = React.useCallback(() => setIsQuickAddOpen(false), []);

  // Global keyboard shortcut: Press 'q' or 'c' to open Quick-Add
  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (
        activeTag === "input" ||
        activeTag === "textarea" ||
        activeTag === "select" ||
        (document.activeElement as HTMLElement)?.isContentEditable
      ) {
        return;
      }

      if ((event.key === "q" || event.key === "Q") && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        event.preventDefault();
        setIsQuickAddOpen(true);
      }

      if ((event.key === "a" || event.key === "A") && (event.shiftKey || event.ctrlKey)) {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent("openAiQuickAdd"));
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <QuickAddContext.Provider
      value={{
        isOpen: isQuickAddOpen,
        openQuickAdd,
        closeQuickAdd,
      }}
    >
      <div className="flex min-h-screen bg-background">
        <Sidebar
          onOpenQuickAdd={openQuickAdd}
          subscriptionStatus={profile?.subscription_status}
          trialEndsAt={profile?.trial_ends_at}
        />

        <div className="flex flex-1 flex-col min-w-0">
          <Header
            email={user.email}
            timezone={profile?.timezone}
            onOpenQuickAdd={openQuickAdd}
          />

          <main className="flex-1 pb-20 md:pb-8 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
            {children}
          </main>

          <MobileNav onOpenQuickAdd={openQuickAdd} />
        </div>

        {/* Global Quick Add Modal triggered from Sidebar, Header, MobileNav, or Hotkey Q */}
        <QuickAddModal
          isOpen={isQuickAddOpen}
          onClose={closeQuickAdd}
          onRecordCreated={() => {
            // Dispatch window event so current view can refresh if needed
            window.dispatchEvent(new CustomEvent("recordCreated"));
          }}
        />
      </div>
    </QuickAddContext.Provider>
  );
}
