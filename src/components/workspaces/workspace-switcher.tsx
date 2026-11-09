"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Check, Plus, Building2, Home } from "lucide-react";
import Link from "next/link";

interface Workspace {
  id: string;
  name: string;
  is_family: boolean;
}

export function WorkspaceSwitcher() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Read from localStorage if set
    const saved = localStorage.getItem("prt_active_workspace");
    if (saved) setSelectedId(saved);

    fetch("/api/workspaces")
      .then((res) => res.json())
      .then((data) => {
        if (data.workspaces) setWorkspaces(data.workspaces);
      })
      .catch(() => {});
  }, []);

  const handleSelect = (id: string | null) => {
    setSelectedId(id);
    if (id) {
      localStorage.setItem("prt_active_workspace", id);
    } else {
      localStorage.removeItem("prt_active_workspace");
    }
    setIsOpen(false);
    router.refresh();
  };

  const activeWs = workspaces.find((w) => w.id === selectedId);

  return (
    <div className="relative w-full px-3 mb-2">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-2 rounded-xl bg-muted/50 hover:bg-muted border border-border text-left transition-colors text-xs"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1 rounded bg-background border border-border text-foreground">
            {activeWs ? <Building2 className="w-3.5 h-3.5 text-indigo-500" /> : <Home className="w-3.5 h-3.5 text-emerald-500" />}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-foreground truncate">
              {activeWs ? activeWs.name : "Personal Space"}
            </p>
            <p className="text-[10px] text-muted-foreground truncate">
              {activeWs ? (activeWs.is_family ? "Family Workspace" : "Team Workspace") : "Private to you"}
            </p>
          </div>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-3 right-3 top-full mt-1.5 z-50 bg-popover border border-border rounded-xl shadow-xl p-1.5 space-y-1 text-xs animate-in fade-in-50 duration-100">
            {/* Personal Space option */}
            <button
              onClick={() => handleSelect(null)}
              className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-muted text-left transition-colors"
            >
              <div className="flex items-center gap-2">
                <Home className="w-3.5 h-3.5 text-emerald-500" />
                <span className="font-medium text-foreground">Personal Space</span>
              </div>
              {!selectedId && <Check className="w-3.5 h-3.5 text-primary" />}
            </button>

            {/* Workspaces */}
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                onClick={() => handleSelect(ws.id)}
                className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-muted text-left transition-colors"
              >
                <div className="flex items-center gap-2 truncate">
                  <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span className="font-medium text-foreground truncate">{ws.name}</span>
                </div>
                {selectedId === ws.id && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
              </button>
            ))}

            <div className="border-t border-border pt-1 mt-1">
              <Link
                href="/settings/workspaces"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-1.5 p-2 rounded-lg hover:bg-muted text-primary text-[11px] font-medium transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Manage Workspaces</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
