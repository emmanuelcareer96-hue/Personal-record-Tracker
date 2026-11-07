"use client";

import * as React from "react";
import { User, Globe, Mail, Save, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

const COMMON_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Zurich",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Pacific/Auckland",
];

interface ProfileSettingsFormProps {
  initialProfile?: {
    timezone: string;
    week_start_day: number;
    currency: string;
    email_digest_weekly?: boolean;
    email_digest_monthly?: boolean;
  } | null;
}

export function ProfileSettingsForm({ initialProfile }: ProfileSettingsFormProps) {
  const { addToast } = useToast();
  const [timezone, setTimezone] = React.useState(initialProfile?.timezone || "UTC");
  const [weekStartDay, setWeekStartDay] = React.useState<number>(initialProfile?.week_start_day ?? 1);
  const [currency, setCurrency] = React.useState(initialProfile?.currency || "USD");
  const [digestWeekly, setDigestWeekly] = React.useState(Boolean(initialProfile?.email_digest_weekly));
  const [digestMonthly, setDigestMonthly] = React.useState(Boolean(initialProfile?.email_digest_monthly));
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isSendingTest, setIsSendingTest] = React.useState<"week" | "month" | null>(null);

  async function handleSendTestDigest(periodType: "week" | "month") {
    setIsSendingTest(periodType);
    try {
      const res = await fetch("/api/profile/test-digest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send test digest");

      addToast({
        type: "success",
        title: "Test digest sent",
        message: data.message,
      });
    } catch (err: any) {
      addToast({ type: "error", title: "Test Failed", message: err.message });
    } finally {
      setIsSendingTest(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timezone,
          week_start_day: weekStartDay,
          currency,
          email_digest_weekly: digestWeekly,
          email_digest_monthly: digestMonthly,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to update profile");
      }

      addToast({
        type: "success",
        title: "Preferences saved",
        message: "Your profile and timezone preferences have been updated.",
      });
    } catch (err: any) {
      addToast({ type: "error", title: "Save failed", message: err.message });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-border bg-card p-5 shadow-sm text-left space-y-6"
    >
      <div>
        <h3 className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
          <Globe className="h-4 w-4" />
          Timezone & Preferences
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Summaries, day boundaries, and email digests are computed using your configured timezone.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Timezone */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-foreground">
            IANA Timezone
          </label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>

        {/* Week Start Day */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-foreground">
            Week Starts On
          </label>
          <select
            value={weekStartDay}
            onChange={(e) => setWeekStartDay(Number(e.target.value))}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value={1}>Monday (ISO standard)</option>
            <option value={0}>Sunday</option>
          </select>
        </div>

        {/* Currency */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-foreground">
            Default Currency
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="CAD">CAD ($)</option>
            <option value="AUD">AUD ($)</option>
            <option value="JPY">JPY (¥)</option>
          </select>
        </div>
      </div>

      {/* Email Digest Toggles */}
      <div className="pt-2 border-t border-border/50 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5" />
            Email Digest Subscriptions
          </h4>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSendingTest !== null}
              onClick={() => handleSendTestDigest("week")}
              className="text-[11px] h-7 px-2"
            >
              {isSendingTest === "week" ? (
                <Loader2 className="h-3 w-3 animate-spin mr-1" />
              ) : (
                <Send className="h-3 w-3 mr-1 text-muted-foreground" />
              )}
              Test Weekly
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSendingTest !== null}
              onClick={() => handleSendTestDigest("month")}
              className="text-[11px] h-7 px-2"
            >
              {isSendingTest === "month" ? (
                <Loader2 className="h-3 w-3 animate-spin mr-1" />
              ) : (
                <Send className="h-3 w-3 mr-1 text-muted-foreground" />
              )}
              Test Monthly
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={digestWeekly}
              onChange={(e) => setDigestWeekly(e.target.checked)}
              className="h-4 w-4 rounded border-input text-foreground focus:ring-ring"
            />
            <span>Send weekly Monday morning performance digest</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={digestMonthly}
              onChange={(e) => setDigestMonthly(e.target.checked)}
              className="h-4 w-4 rounded border-input text-foreground focus:ring-ring"
            />
            <span>Send monthly 1st-of-the-month rollup summary digest</span>
          </label>
        </div>
      </div>

      <div className="flex justify-end pt-2 border-t border-border/40">
        <Button type="submit" size="sm" isLoading={isSubmitting} className="gap-1.5">
          <Save className="h-3.5 w-3.5" />
          Save Preferences
        </Button>
      </div>
    </form>
  );
}
