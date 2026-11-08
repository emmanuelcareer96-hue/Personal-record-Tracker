"use client";

import * as React from "react";
import { useState, useEffect, useCallback } from "react";
import { Users, Plus, Building2, UserPlus, Trash2, Heart, Mail } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function WorkspacesSettingsPage() {
  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [activeWsId, setActiveWsId] = useState<string | null>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [invites, setInvites] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // New Workspace form
  const [newWsName, setNewWsName] = useState("");
  const [isFamily, setIsFamily] = useState(false);
  const [isCreatingWs, setIsCreatingWs] = useState(false);

  // Invite member form
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [isInviting, setIsInviting] = useState(false);
  const [inviteMessage, setInviteMessage] = useState<string | null>(null);

  const loadWorkspaces = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/workspaces");
      const data = await res.json();
      if (data.workspaces) {
        setWorkspaces(data.workspaces);
        if (data.workspaces.length > 0) {
          setActiveWsId((prev) => prev || data.workspaces[0].id);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadWorkspaceDetails = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/workspaces/${id}/members`);
      const data = await res.json();
      if (data.members) setMembers(data.members);
      if (data.invites) setInvites(data.invites);
    } catch {}
  }, []);

  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  useEffect(() => {
    if (activeWsId) {
      loadWorkspaceDetails(activeWsId);
    }
  }, [activeWsId, loadWorkspaceDetails]);

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    setIsCreatingWs(true);

    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newWsName.trim(), is_family: isFamily }),
      });

      const data = await res.json();
      if (data.workspace) {
        setWorkspaces((prev) => [...prev, data.workspace]);
        setActiveWsId(data.workspace.id);
        setNewWsName("");
        setIsFamily(false);
      }
    } finally {
      setIsCreatingWs(false);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWsId || !inviteEmail.trim()) return;
    setIsInviting(true);
    setInviteMessage(null);

    try {
      const res = await fetch(`/api/workspaces/${activeWsId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to invite member");
      }

      setInviteMessage(data.message);
      setInviteEmail("");
      loadWorkspaceDetails(activeWsId);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsInviting(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!activeWsId || !confirm("Remove this member from workspace?")) return;
    await fetch(`/api/workspaces/${activeWsId}/members?memberId=${memberId}`, { method: "DELETE" });
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
  };

  const activeWs = workspaces.find((w) => w.id === activeWsId);

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">Collaborative & Family Workspaces</h2>
        <p className="text-sm text-muted-foreground">
          Track shared tasks, family budgets, or team projects together with role-based member permissions.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Workspaces List & Create */}
        <div className="space-y-4">
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center justify-between">
                <span>Your Workspaces</span>
                <span className="text-xs text-muted-foreground font-normal">{workspaces.length} total</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 p-3 pt-0">
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  onClick={() => setActiveWsId(ws.id)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-colors ${
                    activeWsId === ws.id
                      ? "bg-primary/10 text-primary font-semibold border border-primary/20"
                      : "hover:bg-muted text-foreground border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {ws.is_family ? (
                      <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    ) : (
                      <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    )}
                    <span className="truncate">{ws.name}</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0 capitalize">
                    {ws.is_family ? "Family" : "Team"}
                  </span>
                </button>
              ))}

              {workspaces.length === 0 && !isLoading && (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  No workspaces yet. Create one below!
                </p>
              )}
            </CardContent>
          </Card>

          {/* Create Workspace Card */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Create Workspace
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateWorkspace} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Studio, Smith Family"
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />

                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFamily}
                    onChange={(e) => setIsFamily(e.target.checked)}
                    className="rounded border-border text-primary focus:ring-primary h-3.5 w-3.5"
                  />
                  <span>Family Workspace (Shared budget & tasks)</span>
                </label>

                <Button
                  type="submit"
                  size="sm"
                  disabled={isCreatingWs || !newWsName.trim()}
                  className="w-full gap-1.5 text-xs h-8"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Workspace</span>
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right: Workspace Details & Members */}
        <div className="md:col-span-2 space-y-4">
          {activeWs ? (
            <>
              {/* Workspace Header */}
              <Card className="border-border">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-primary/10 text-primary">
                        {activeWs.is_family ? <Heart className="w-5 h-5 text-rose-500" /> : <Building2 className="w-5 h-5" />}
                      </div>
                      <div>
                        <CardTitle className="text-base font-bold">{activeWs.name}</CardTitle>
                        <CardDescription className="text-xs">
                          {activeWs.is_family ? "Family Workspace" : "Team Workspace"} &bull; Created {new Date(activeWs.created_at).toLocaleDateString()}
                        </CardDescription>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* Invite Member Form */}
                  <form onSubmit={handleInviteMember} className="space-y-2">
                    <label className="text-xs font-semibold text-foreground">Invite Member</label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Mail className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          required
                          placeholder="member@example.com"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          className="w-full pl-8 pr-3 py-2 text-xs bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      <select
                        value={inviteRole}
                        onChange={(e) => setInviteRole(e.target.value)}
                        className="px-2 py-2 text-xs bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="member">Member (Can edit)</option>
                        <option value="admin">Admin (Can invite)</option>
                        <option value="viewer">Viewer (Read only)</option>
                      </select>
                      <Button type="submit" size="sm" disabled={isInviting || !inviteEmail.trim()} className="gap-1.5 text-xs h-9">
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Invite</span>
                      </Button>
                    </div>
                    {inviteMessage && (
                      <p className="text-xs text-emerald-500 font-medium">{inviteMessage}</p>
                    )}
                  </form>

                  {/* Active Members List */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Members ({members.length})
                    </h4>
                    <div className="space-y-1.5">
                      {members.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between p-2.5 bg-muted/40 border border-border rounded-xl text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-zinc-800 flex items-center justify-center font-semibold text-zinc-200 text-xs">
                              {m.email.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{m.email}</p>
                              <p className="text-[10px] text-muted-foreground capitalize">{m.role}</p>
                            </div>
                          </div>

                          {m.role !== "owner" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveMember(m.id)}
                              className="text-muted-foreground hover:text-rose-500 p-1.5 h-7 w-7"
                              title="Remove Member"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pending Invites */}
                  {invites.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-border">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Pending Invitations ({invites.length})
                      </h4>
                      <div className="space-y-1.5">
                        {invites.map((inv) => (
                          <div
                            key={inv.id}
                            className="flex items-center justify-between p-2.5 bg-muted/20 border border-dashed border-border rounded-xl text-xs"
                          >
                            <span className="font-medium text-foreground">{inv.email}</span>
                            <span className="text-[10px] text-amber-500 font-medium">Pending Acceptance</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : (
            <div className="p-12 text-center border border-dashed border-border rounded-2xl space-y-2">
              <Users className="w-8 h-8 text-muted-foreground mx-auto" />
              <h3 className="text-sm font-semibold text-foreground">Select or create a workspace</h3>
              <p className="text-xs text-muted-foreground">
                Workspaces allow sharing and organizing records across family members or coworkers.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
