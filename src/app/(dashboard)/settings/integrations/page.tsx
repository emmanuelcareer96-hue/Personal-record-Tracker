"use client";

import * as React from "react";
import { useState, useEffect, useCallback } from "react";
import { Calendar, Webhook, Key, Copy, Check, RefreshCw, Plus, Trash2, HelpCircle } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function IntegrationsSettingsPage() {
  const [apiKey, setApiKey] = useState<string>("");
  const [calendarToken, setCalendarToken] = useState<string>("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCal, setCopiedCal] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  // Webhooks state
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [newWebhookUrl, setNewWebhookUrl] = useState("");
  const [isAddingWebhook, setIsAddingWebhook] = useState(false);

  const fetchTokens = useCallback(async () => {
    try {
      const res = await fetch("/api/integrations/tokens");
      const data = await res.json();
      if (data.apiKey) setApiKey(data.apiKey);
      if (data.calendarToken) setCalendarToken(data.calendarToken);
    } catch {}
  }, []);

  const fetchWebhooks = useCallback(async () => {
    try {
      const res = await fetch("/api/integrations/webhooks");
      const data = await res.json();
      if (data.webhooks) setWebhooks(data.webhooks);
    } catch {}
  }, []);

  useEffect(() => {
    fetchTokens();
    fetchWebhooks();
  }, [fetchTokens, fetchWebhooks]);

  const regenerateToken = async (type: "apiKey" | "calendarToken") => {
    if (!confirm(`Are you sure you want to regenerate your ${type === "apiKey" ? "API Key" : "Calendar Token"}? Any active integrations using the old token will stop working.`)) {
      return;
    }

    const res = await fetch("/api/integrations/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });

    const data = await res.json();
    if (data.token) {
      if (type === "apiKey") setApiKey(data.token);
      if (type === "calendarToken") setCalendarToken(data.token);
    }
  };

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWebhookUrl.trim()) return;
    setIsAddingWebhook(true);

    try {
      const res = await fetch("/api/integrations/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: newWebhookUrl.trim(),
          events: ["record.created", "summary.daily"],
        }),
      });

      const data = await res.json();
      if (data.webhook) {
        setWebhooks((prev) => [data.webhook, ...prev]);
        setNewWebhookUrl("");
      }
    } finally {
      setIsAddingWebhook(false);
    }
  };

  const handleDeleteWebhook = async (id: string) => {
    if (!confirm("Are you sure you want to remove this webhook endpoint?")) return;
    await fetch(`/api/integrations/webhooks?id=${id}`, { method: "DELETE" });
    setWebhooks((prev) => prev.filter((w) => w.id !== id));
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "https://app.personalrecordstracker.com";
  const calendarUrl = `${origin}/api/calendar/feed?token=${calendarToken}`;
  const curlExample = `curl -X POST "${origin}/api/integrations/incoming" \\
  -H "x-api-key: ${apiKey || "YOUR_API_KEY"}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "type": "time",
    "title": "Deep Work Sprint",
    "numeric_value": 2.5,
    "unit": "hours",
    "category": "Engineering"
  }'`;

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">Calendar & Automation Integrations</h2>
        <p className="text-sm text-muted-foreground">
          Subscribe from Google Calendar, Apple Calendar, or pipe data in and out using Zapier, Make, and Webhooks.
        </p>
      </div>

      {/* 1. Calendar Subscription */}
      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">Live Calendar Subscription (iCal / Webcal)</CardTitle>
              <CardDescription className="text-xs">
                Sync all tasks, habits, and time records directly to Google Calendar, Apple Calendar, or Outlook.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Calendar Feed URL</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={calendarToken ? calendarUrl : "Loading..."}
                className="flex-1 px-3 py-2 text-xs bg-muted/50 border border-border rounded-lg font-mono text-muted-foreground select-all outline-none"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(calendarUrl);
                  setCopiedCal(true);
                  setTimeout(() => setCopiedCal(false), 2000);
                }}
                className="gap-1.5 text-xs h-9"
              >
                {copiedCal ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCal ? "Copied" : "Copy"}</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => regenerateToken("calendarToken")}
                title="Regenerate Calendar Token"
                className="text-xs h-9 text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          <div className="p-3 bg-muted/40 rounded-xl text-xs space-y-1.5 text-muted-foreground">
            <p className="font-semibold text-foreground flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-blue-500" />
              How to add to Google Calendar:
            </p>
            <p>1. Open Google Calendar on web &rarr; click <strong>+</strong> next to &quot;Other calendars&quot;.</p>
            <p>2. Select <strong>&quot;From URL&quot;</strong>, paste the link above, and click <strong>Add calendar</strong>.</p>
          </div>
        </CardContent>
      </Card>

      {/* 2. Inbound REST API & Zapier */}
      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">Inbound API & Zapier / Make Key</CardTitle>
              <CardDescription className="text-xs">
                Log activities programmatically from Apple Shortcuts, Siri, curl, or automation platforms.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground">Personal API Key</label>
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="text-[11px] text-primary hover:underline"
              >
                {showApiKey ? "Hide Key" : "Show Key"}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type={showApiKey ? "text" : "password"}
                readOnly
                value={apiKey || "Loading..."}
                className="flex-1 px-3 py-2 text-xs bg-muted/50 border border-border rounded-lg font-mono text-muted-foreground select-all outline-none"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(apiKey);
                  setCopiedKey(true);
                  setTimeout(() => setCopiedKey(false), 2000);
                }}
                className="gap-1.5 text-xs h-9"
              >
                {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey ? "Copied" : "Copy"}</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => regenerateToken("apiKey")}
                title="Regenerate API Key"
                className="text-xs h-9 text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground">cURL Example Request</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(curlExample);
                  setCopiedCurl(true);
                  setTimeout(() => setCopiedCurl(false), 2000);
                }}
                className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
              >
                {copiedCurl ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCurl ? "Copied Example" : "Copy Example"}</span>
              </button>
            </div>
            <pre className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-[11px] text-zinc-300 font-mono overflow-x-auto">
              {curlExample}
            </pre>
          </div>
        </CardContent>
      </Card>

      {/* 3. Outbound Webhooks */}
      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-500">
              <Webhook className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">Outbound Webhooks</CardTitle>
              <CardDescription className="text-xs">
                Receive instant HTTP POST notifications when new records are logged or daily rollups complete.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAddWebhook} className="flex items-center gap-2">
            <input
              type="url"
              required
              placeholder="https://your-server.com/api/webhook"
              value={newWebhookUrl}
              onChange={(e) => setNewWebhookUrl(e.target.value)}
              className="flex-1 px-3 py-2 text-xs bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <Button type="submit" size="sm" disabled={isAddingWebhook || !newWebhookUrl.trim()} className="gap-1.5 text-xs h-9">
              <Plus className="w-3.5 h-3.5" />
              <span>Add Webhook</span>
            </Button>
          </form>

          {webhooks.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2 text-center border border-dashed border-border rounded-lg">
              No active outbound webhooks configured.
            </p>
          ) : (
            <div className="space-y-2">
              {webhooks.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between p-3 bg-muted/40 border border-border rounded-xl text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-foreground truncate">{w.url}</p>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                      <span className="text-emerald-500 font-medium">● Active</span>
                      <span>Events: {Array.isArray(w.events) ? w.events.join(", ") : "All"}</span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteWebhook(w.id)}
                    className="text-muted-foreground hover:text-rose-500 p-1.5 h-8 w-8"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
